/**
 * Formats that have an in-browser preview, with the content type the preview
 * endpoint serves them as.
 */
export const PREVIEW_CONTENT_TYPES: Record<string, string> = {
  csv: "text/csv; charset=utf-8",
  pdf: "application/pdf",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  geojson: "application/geo+json",
};

/**
 * URL the preview components should load a resource from.
 *
 * Files uploaded to the portal's own storage allow cross-origin requests, so
 * they are loaded directly. Everything else goes through /api/preview, because
 * most external sites do not send CORS headers and the browser would block the
 * request ("Failed to fetch").
 */
export function getResourcePreviewUrl(resource: {
  id?: string;
  url?: string;
  format?: string;
}): string {
  const url = resource.url ?? "";
  const format = (resource.format ?? "").toLowerCase();
  if (
    !resource.id ||
    !PREVIEW_CONTENT_TYPES[format] ||
    url.startsWith("https://blob.datopian")
  ) {
    return url;
  }
  return `/api/preview/${resource.id}`;
}
