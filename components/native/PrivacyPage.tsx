import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { findRoute, siteConfig } from "@/lib/site-config";
import { richCopy } from "@/components/site/RichCopy";
import { ContentSections } from "@/components/site/ContentSections";
import content from "@/content/privacy.json";

const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

export function PrivacyPage() {
  const config = siteConfig;
  const lastModified = findRoute("/privacy/")?.lastModified;
  const updated = lastModified
    ? { iso: lastModified, label: UPDATED_FORMAT.format(new Date(lastModified)) }
    : null;
  return (
    <>
      <SiteHeader config={config} />
      <main className="doc" id="main">
        <header className="hero">
          <h1>{content.h1}</h1>
          <p className="lead">{richCopy(content.heroText)}</p>
          {updated && (
            <p className="page-updated">
              Last updated:{" "}
              <time dateTime={updated.iso}>{updated.label}</time>
            </p>
          )}
        </header>
        <ContentSections sections={content.sections} headingIdPrefix="privacy" />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
