import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { siteConfig, findRoute } from "@/lib/site-config";
import { richCopy } from "@/components/site/RichCopy";
import { ContentSections } from "@/components/site/ContentSections";
import { NameGeneratorTool } from "@/components/native/NameGeneratorTool";
import content from "@/content/random-name-generator.json";

const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

/** /random-name-generator/ — built-in pool in, one name out, wheel pick on top. Approved copy below. */
export default function RandomNameGeneratorPage() {
  const config = siteConfig;
  const lastModified = findRoute("/random-name-generator/")?.lastModified;
  const updated = lastModified
    ? { iso: lastModified, label: UPDATED_FORMAT.format(new Date(lastModified)) }
    : null;
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="wrap">
          <section className="hero narrow">
            <h1>{content.h1}</h1>
          </section>

          <div id="tool">
            <NameGeneratorTool />
          </div>

          <p className="lead under-tool">{richCopy(content.heroText)}</p>

          {updated && (
            <p className="page-updated">
              Last updated:{" "}
              <time dateTime={updated.iso}>{updated.label}</time>
            </p>
          )}

          <ContentSections sections={content.sections} headingIdPrefix="rngr" faq={content.faq} />
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
