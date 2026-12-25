import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { richCopy } from "@/components/site/RichCopy";
import { ContentSections } from "@/components/site/ContentSections";
import { NameGeneratorTool } from "@/components/native/NameGeneratorTool";
import content from "@/content/random-name-generator.json";

/** /random-name-generator/ — built-in pool in, one name out, wheel pick on top. Approved copy below. */
export default function RandomNameGeneratorPage() {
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
            <NameGeneratorTool />
          </div>

          <p className="lead under-tool">{richCopy(content.heroText)}</p>

          <ContentSections sections={content.sections} headingIdPrefix="rngr" faq={content.faq} />
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
