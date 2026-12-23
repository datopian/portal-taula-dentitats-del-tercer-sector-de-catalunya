import { GetServerSideProps } from "next";
import Head from "next/head";
import OrgNavCrumbs from "@/components/organization/individualPage/OrgNavCrumbs";
import OrgInfo from "@/components/organization/individualPage/OrgInfo";
import Layout from "@/components/_shared/Layout";
import Tabs from "@/components/_shared/Tabs";
import styles from "styles/DatasetInfo.module.scss";
import DatasetList from "@/components/_shared/DatasetList";
import { getOrganization } from "@/lib/queries/orgs";
import { getAllDatasetsOf } from "@/lib/queries/dataset";

import HeroSection from "@/components/_shared/HeroSection";
import { OrganizationIndividualPageStructuredData } from "@/components/schema/OrganizationIndividualPageStructuredData";
import useTranslation from "next-translate/useTranslation";

export const getServerSideProps: GetServerSideProps = async (context) => {
  let orgName = context.params?.org as string;
  if (!orgName || !orgName.startsWith("@")) {
    return {
      notFound: true,
    };
  }
  orgName = orgName.split("@")[1];
  let org = await getOrganization({
    name: orgName as string,
    include_datasets: false,
  });

  org = {
    ...org,
    packages: await getAllDatasetsOf({ orgId: org.id }),
  };

  if (!org) {
    return {
      notFound: true,
    };
  }
  return {
    props: {
      org,
    },
  };
};

// Preserve the description managed in PortalJS; only format the Taula introduction.
function formatOrganizationDescription(org: { name: string; description?: string }) {
  const description: string = (org.description ?? "")
    .replace(/<\/?[^>]+(>|$)/g, "");
  if (org.name !== "taula-dentitats-del-tercer-sector-de-catalunya") {
    return description;
  }

  const namePattern = /Taula d[’\']entitats del Tercer Sector Social de Catalunya/;
  const paragraphs = description.split(/(?<=salut mental\.)\s+(?=Consulta informació)/i);
  return paragraphs.map((paragraph, index) => {
    const nameMatch = paragraph.match(namePattern);
    const nameIndex = nameMatch?.index ?? -1;
    const name = nameMatch?.[0] ?? "";
    return (
      <p key={index} className={index > 0 ? "mt-4" : undefined}>
        {nameIndex === -1 ? paragraph : (
          <>
            {paragraph.slice(0, nameIndex)}
            <a href="https://www.tercersector.cat/" className="underline hover:text-accent">
              {name}
            </a>
            {paragraph.slice(nameIndex + name.length)}
          </>
        )}
      </p>
    );
  });
}

export default function OrgPage({ org }): JSX.Element {
  const {t} = useTranslation("common");
  const tabs = [
    {
      id: "datasets",
      content: org.packages ? (
        <DatasetList datasets={org.packages ? org.packages : []} />
      ) : (
        ""
      ),
      title: t("datasets") 
    },
  ];
  return (
    <>
      <OrganizationIndividualPageStructuredData org={org} />
      {org && (
        <Layout>
          <HeroSection
            title={org.title}
            cols="6"
            description={formatOrganizationDescription(org)}
          />
          <OrgNavCrumbs
            org={{
              name: org?.name,
              title: org?.title,
            }}
          />
          <div className="grid mt-8 grid-rows-datasetpage-hero">
            <section className="grid row-start-2 row-span-2 col-span-full">
              <div className="custom-container">
                {org && (
                  <main className={styles.main}>
                    <OrgInfo org={org} />
                    <div>
                      <Tabs items={tabs} />
                    </div>
                  </main>
                )}
              </div>
            </section>
          </div>
        </Layout>
      )}
    </>
  );
}
