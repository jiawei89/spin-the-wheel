import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { richCopy } from "@/components/site/RichCopy";
import { ContentSections } from "@/components/site/ContentSections";
import { NumberGeneratorTool } from "@/components/native/NumberGeneratorTool";
import content from "@/content/random-number-generator.json";

/** /random-number-generator/ — range in, one number out, no wheel. Approved copy below. */
export default function RandomNumberGeneratorPage() {
  const config = siteConfig;
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="wrap">
          <section className="hero narrow">
            <h1>{content.h1}</h1>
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
