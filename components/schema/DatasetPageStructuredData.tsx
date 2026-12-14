import nextSeoConfig, { imageUrl, siteTitle, url } from "@/next-seo.config";
import { Dataset } from "@portaljs/ckan";
import { BreadcrumbJsonLd, LogoJsonLd, NextSeo, DatasetJsonLd } from "next-seo";
import { DEFAULT_LICENSE, getDatasetRights } from "@/lib/utils";

// Schema.org expects the licence as a URL: plain-text Rights are left out
// (they're shown on the page), and datasets without Rights get CC BY 4.0
function structuredLicense(rights?: string) {
  if (!rights) return DEFAULT_LICENSE.url;
  return /^https?:\/\//.test(rights) ? rights : undefined;
}

export function DatasetPageStructuredData({
  dataset,
}: {
  dataset: Dataset & { rights?: string };
}) {
  const title = dataset.title || dataset.name
  const ownerOrg = dataset?.organization?.name || "Organization"
  const datasetUrl = `${url}/@${ownerOrg}/${dataset.name}`
  const description = dataset.notes || "Pàgina del conjunt de dades " + title

  return (
    <>
      <LogoJsonLd
        url={datasetUrl}
        logo={`${url}/favicon.ico`}
      />
      <NextSeo
        canonical={datasetUrl}
        title={`${title} | ${siteTitle}`}
        description={description}
        openGraph={{
          url: datasetUrl,
          title: `${title} | ${siteTitle}`,
          description: description,
          images: [
            {
              url: imageUrl,
              alt: title,
              width: 1200,
              height: 627,
            },
          ],
          site_name: siteTitle,
        }}
        twitter={nextSeoConfig.twitter}
      />
      <BreadcrumbJsonLd
        itemListElements={[
          {
            position: 1,
            name: 'Inici',
            item: url,
          },
          {
            position: 2,
            name: ownerOrg,
            item: `${url}/@${ownerOrg}`,
          },
          {
            position: 3,
            name: title,
            item: datasetUrl
          },
        ]}
      />
      <DatasetJsonLd
        id={`${datasetUrl}#webpage`}
        url={datasetUrl}
        name={title}
        description={description}
      />
      <DatasetJsonLd
        id={`${datasetUrl}#dataset`}
        url={datasetUrl}
        name={title}
        description={description}
        creator={{
          '@type': 'Organization',
          name: ownerOrg,
        }}
        keywords={dataset.tags?.map(tag => tag.name) || []}
        license={structuredLicense(getDatasetRights(dataset))}
        distribution={
          dataset.resources?.map(res => ({
            '@type': 'DataDownload',
            encodingFormat: res.format,
            contentUrl: res.url,
            name: res.name,
          })) || []
        }
      />
    </>
  );
}
