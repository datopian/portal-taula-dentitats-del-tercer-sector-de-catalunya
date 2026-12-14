import Link from "next/link";
import {  Resource, Tag } from "@portaljs/ckan";
import { ArrowDownTrayIcon } from "@heroicons/react/20/solid";
import {
  DEFAULT_LICENSE,
  formatLabel,
  getDatasetRights,
  getTimeAgo,
} from "@/lib/utils";
import { Dataset } from "@/schemas/dataset.interface";
import { RiExternalLinkLine } from "react-icons/ri";
import useTranslation from "next-translate/useTranslation";

function uniqueFormat(resources) {
  const formats = resources.map((item: Resource) => item.format);
  return [...new Set(formats)];
}

export default function DatasetInfo({
  dataset,
}: {
  dataset: Dataset & { _name: string };
}) {
  const {t} = useTranslation("common");
  const metaFormats = [
    { format: "jsonld", label: "JSON-LD" },
    { format: "rdf", label: "RDF" },
    { format: "ttl", label: "TTL" },
  ];

  const rights = getDatasetRights(dataset);

  const dms = process.env.NEXT_PUBLIC_DMS
  const [apiUrl, mainOrgName] = dms.split("/@");

  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-y-3">
        {dataset.type === "visualization" && !!dataset.external_url && (
          <a
            href={dataset.external_url}
            className={`font-medium flex items-center gap-1 text-accent`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <RiExternalLinkLine className="w-5 h-5" />
            {t("accessVisualization")}
          </a>
        )}
        {!!dataset.resources.length && (
          <span className="font-medium text-gray-500 inline">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="w-5 h-5 text-accent inline mr-1"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3.75 9.776c.112-.017.227-.026.344-.026h15.812c.117 0 .232.009.344.026m-16.5 0a2.25 2.25 0 00-1.883 2.542l.857 6a2.25 2.25 0 002.227 1.932H19.05a2.25 2.25 0 002.227-1.932l.857-6a2.25 2.25 0 00-1.883-2.542m-16.5 0V6A2.25 2.25 0 016 3.75h3.879a1.5 1.5 0 011.06.44l2.122 2.12a1.5 1.5 0 001.06.44H18A2.25 2.25 0 0120.25 9v.776"
              />
            </svg>
            {t("files")}: {dataset.resources.length}
          </span>
        )}

        {!!dataset.resources.length && (
          <span className="font-medium text-gray-500 inline">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="h-5 w-5 text-accent inline mr-1"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M7.5 3.75H6A2.25 2.25 0 003.75 6v1.5M16.5 3.75H18A2.25 2.25 0 0120.25 6v1.5m0 9V18A2.25 2.25 0 0118 20.25h-1.5m-9 0H6A2.25 2.25 0 013.75 18v-1.5M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
             {t("formats")}: {uniqueFormat(dataset.resources).map(formatLabel).join(", ")}
          </span>
        )}
        <span className="font-medium text-gray-500 inline">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="w-5 h-5 text-accent inline mr-1"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5m-9-6h.008v.008H12v-.008zM12 15h.008v.008H12V15zm0 2.25h.008v.008H12v-.008zM9.75 15h.008v.008H9.75V15zm0 2.25h.008v.008H9.75v-.008zM7.5 15h.008v.008H7.5V15zm0 2.25h.008v.008H7.5v-.008zm6.75-4.5h.008v.008h-.008v-.008zm0 2.25h.008v.008h-.008V15zm0 2.25h.008v.008h-.008v-.008zm2.25-4.5h.008v.008H16.5v-.008zm0 2.25h.008v.008H16.5V15z"
            />
          </svg>
           {t("created")}:{" "}
          {dataset.metadata_created && getTimeAgo(dataset.metadata_created)}
        </span>
        <span className="font-medium text-gray-500 inline">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="h-5 w-5 text-accent inline mr-1"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
           {t("updated")}:{" "}
          {dataset.metadata_modified && getTimeAgo(dataset.metadata_modified)}
        </span>
      </div>
      <div className="my-4 border-t" />
      <div className="flex flex-wrap gap-1">
        {dataset.tags?.map((tag: Tag) => (
          <span
            className="bg-accent px-4 py-1 rounded-full text-white"
            key={tag.id}
          >
            {tag.display_name}
          </span>
        ))}
      </div>
      <span className="font-medium text-gray-500 inline">
        <div className="flex flex-wrap gap-x-2 items-center">
          <div>{t("exportMetadataAs")}: </div>
          {metaFormats.map((item) => (
            <div key={item.format}>
              <Link
                href={`${apiUrl}/dataset/${mainOrgName}--${dataset._name}.${item.format}`}
                className="font-semibold group flex gap-0.5 hover:text-darkaccent"
              >
                <div className="text-accent group-hover:text-darkaccent transition flex items-center justify-center">
                  <ArrowDownTrayIcon className="h-4 w-4" />
                </div>
                <div className="uppercase">{item.label}</div>
              </Link>
            </div>
          ))}
        </div>
      </span>
      <div className="mt-4 pt-4 border-t">
        <span className="font-medium text-gray-500 inline">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="w-5 h-5 text-accent inline mr-1"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M16.5 10.5V7.875a4.5 4.5 0 10-9 0V10.5M6 10.5h12A1.5 1.5 0 0119.5 12v6A1.5 1.5 0 0118 19.5H6A1.5 1.5 0 014.5 18v-6A1.5 1.5 0 016 10.5z"
            />
          </svg>
          Llicència:{" "}
          {rights ? (
            // The dataset's own reuse conditions, e.g. the provider's terms
            <span className="text-gray-700">{rights}</span>
          ) : (
            <>
              <a
                href={DEFAULT_LICENSE.url}
                className="text-accent hover:text-darkaccent transition"
                target="_blank"
                rel="noopener noreferrer"
              >
                {DEFAULT_LICENSE.title}
              </a>
              <a
                href="https://opendefinition.org/od/2.1/en/"
                className="inline-flex items-center ml-2"
                target="_blank"
                rel="noopener noreferrer"
              >
                {/* Text badge: the external Open Definition image is no longer served */}
                <span className="border border-accent text-accent rounded px-1 text-[10px] font-semibold uppercase leading-4">
                  Dades obertes
                </span>
              </a>
            </>
          )}
        </span>
      </div>
    </div>
  );
}
