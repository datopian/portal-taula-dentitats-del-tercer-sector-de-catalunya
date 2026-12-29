import type { NextApiRequest, NextApiResponse } from "next";
import { lookup } from "dns/promises";
import { isIP } from "net";
import { Readable } from "stream";
import { PREVIEW_CONTENT_TYPES } from "@/lib/resourcePreview";

/**
 * Serves the file behind a public catalogue resource from the portal's own
 * origin, so the in-browser previews (PDF, CSV, Excel, GeoJSON) also work for
 * files hosted on sites that do not send CORS headers.
 *
 * It is not an open proxy: the caller passes a resource id, never a URL, and
 * the URL is read from the catalogue.
 */

const MAX_BYTES = 100 * 1024 * 1024;
const MAX_REDIRECTS = 5;
const TIMEOUT_MS = 30_000;

export const config = {
  api: { responseLimit: false },
};

function isPrivateAddress(address: string): boolean {
  const ip = address.toLowerCase().replace(/^::ffff:/, "");
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    );
  }
  return (
    ip === "::" ||
    ip === "::1" ||
    ip.startsWith("fc") ||
    ip.startsWith("fd") ||
    ip.startsWith("fe80")
  );
}

async function assertPublicHttpUrl(rawUrl: string): Promise<URL> {
  const url = new URL(rawUrl);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Unsupported protocol");
  }
  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(hostname)
    ? [{ address: hostname }]
    : await lookup(hostname, { all: true });
  if (!addresses.length || addresses.some((a) => isPrivateAddress(a.address))) {
    throw new Error("Host not allowed");
  }
  return url;
}

async function fetchFollowingRedirects(
  rawUrl: string,
  signal: AbortSignal
): Promise<Response> {
  let current = rawUrl;
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    const url = await assertPublicHttpUrl(current);
    const response = await fetch(url, {
      redirect: "manual",
      signal,
      headers: {
        Accept: "*/*",
        "User-Agent": "Mozilla/5.0 (compatible; PortalJS resource preview)",
      },
    });
    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) {
      await response.body?.cancel();
      current = new URL(location, url).toString();
      continue;
    }
    return response;
  }
  throw new Error("Too many redirects");
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const resourceId = req.query.resourceId;
  if (typeof resourceId !== "string" || !/^[\w-]{1,100}$/.test(resourceId)) {
    return res.status(400).json({ error: "Invalid resource id" });
  }

  let resource: { url?: string; format?: string } | undefined;
  try {
    const lookupResponse = await fetch(
      `${process.env.NEXT_PUBLIC_DMS}/api/3/action/resource_show?id=${resourceId}`
    );
    resource = lookupResponse.ok
      ? (await lookupResponse.json())?.result
      : undefined;
  } catch (e) {
    return res.status(502).json({ error: "Could not reach the catalogue" });
  }

  if (!resource?.url) {
    return res.status(404).json({ error: "Resource not found" });
  }

  // The content type comes from the resource format, never from the remote
  // server, so the remote file is only ever served as inert data.
  const contentType =
    PREVIEW_CONTENT_TYPES[(resource.format ?? "").toLowerCase()];
  if (!contentType) {
    return res.status(415).json({ error: "Format has no preview" });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  res.on("close", () => clearTimeout(timeout));

  try {
    const upstream = await fetchFollowingRedirects(
      resource.url,
      controller.signal
    );
    if (!upstream.ok || !upstream.body) {
      await upstream.body?.cancel();
      return res.status(502).json({ error: "Could not fetch the file" });
    }

    const length = Number(upstream.headers.get("content-length"));
    if (length > MAX_BYTES) {
      await upstream.body.cancel();
      return res.status(413).json({ error: "File too large to preview" });
    }

    res.status(200);
    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Disposition", "inline");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
    res.setHeader(
      "Cache-Control",
      "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400"
    );
    if (length > 0 && !upstream.headers.get("content-encoding")) {
      res.setHeader("Content-Length", String(length));
    }

    if (req.method === "HEAD") {
      await upstream.body.cancel();
      return res.end();
    }

    let sent = 0;
    const body = Readable.fromWeb(upstream.body as any);
    body.on("data", (chunk: Buffer) => {
      sent += chunk.length;
      if (sent > MAX_BYTES) {
        body.destroy(new Error("File too large to preview"));
      }
    });
    body.on("error", () => res.destroy());
    body.pipe(res);
  } catch (e) {
    if (!res.headersSent) {
      return res.status(502).json({ error: "Could not fetch the file" });
    }
    res.destroy();
  }
}
