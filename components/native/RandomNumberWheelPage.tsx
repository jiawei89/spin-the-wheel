import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { siteConfig, findRoute } from "@/lib/site-config";
import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { richCopy } from "@/components/site/RichCopy";
import { ContentSections } from "@/components/site/ContentSections";
import content from "@/content/random-number-wheel.json";

/** /random-number-wheel/ — number wheel, range mode on load, approved copy below. */
export default function RandomNumberWheelPage() {
  const config = siteConfig;
  const lastModified = findRoute("/random-number-wheel/")?.lastModified;
  const updated = lastModified
    ? { iso: lastModified, label: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date(lastModified)) }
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
            <WheelTool
              toolId="number-wheel"
              strings={WHEEL_STRINGS}
              defaultMode="range"
              defaultMin={1}
              defaultMax={100}
            />
          </div>

          <p className="lead under-tool">{richCopy(content.heroText)}</p>

          <ContentSections
            sections={content.sections}
            headingIdPrefix="rnw"
            faq={content.faq}
            closing={
              <section className="closing" aria-labelledby="rnw-closing">
                <h2 id="rnw-closing">Set your range and spin</h2>
                <p>
                  Any range works — 1 to 100, 1 to 5, 250 to 300. Put the numbers in, press Spin, and the wheel picks
                  one.
                </p>
                <a className="btn-primary closingbtn" href="#tool">
                  Spin for a number
                </a>
              </section>
            }
          />
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
