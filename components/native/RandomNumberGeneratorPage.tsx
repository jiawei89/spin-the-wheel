import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { siteConfig, findRoute } from "@/lib/site-config";
import { richCopy } from "@/components/site/RichCopy";
import { ContentSections } from "@/components/site/ContentSections";
import { NumberGeneratorTool } from "@/components/native/NumberGeneratorTool";
import content from "@/content/random-number-generator.json";

const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

/** /random-number-generator/ — range in, one number out, no wheel. Approved copy below. */
export default function RandomNumberGeneratorPage() {
  const config = siteConfig;
  const lastModified = findRoute("/random-number-generator/")?.lastModified;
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
            {updated && (
              <p className="page-updated">
                Last updated:{" "}
                <time dateTime={updated.iso}>{updated.label}</time>
              </p>
            )}
          </section>

          <div id="tool">
            <NumberGeneratorTool />
          </div>

          <p className="lead under-tool">{richCopy(content.heroText)}</p>

          <ContentSections sections={content.sections} headingIdPrefix="rng" faq={content.faq} />
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
