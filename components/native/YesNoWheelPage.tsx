import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { siteConfig, findRoute } from "@/lib/site-config";
import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { richCopy } from "@/components/site/RichCopy";
import { ContentSections } from "@/components/site/ContentSections";
import content from "@/content/yes-no-wheel.json";

const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

/** /yes-no-wheel/ — a two-slice Yes / No wheel, approved copy below. */
export default function YesNoWheelPage() {
  const config = siteConfig;
  const lastModified = findRoute("/yes-no-wheel/")?.lastModified;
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
            <WheelTool
              toolId="wheel-spinner"
              strings={WHEEL_STRINGS}
              defaultMode="entries"
              defaultEntries={"Yes\nNo"}
            />
          </div>

          <p className="lead under-tool">{richCopy(content.heroText)}</p>

          <ContentSections
            sections={content.sections}
            headingIdPrefix="ynw"
            faq={content.faq}
            closing={
              <section className="closing" aria-labelledby="ynw-closing">
                <h2 id="ynw-closing">Let the wheel decide</h2>
                <p>Ask your question out loud, press Spin, and take the answer the wheel lands on.</p>
                <a className="btn-primary closingbtn" href="#tool">
                  Spin yes or no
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
