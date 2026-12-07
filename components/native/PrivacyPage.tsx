import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { richCopy } from "@/components/site/RichCopy";
import { ContentSections } from "@/components/site/ContentSections";
import content from "@/content/privacy.json";

export function PrivacyPage() {
  const config = siteConfig;
  return (
    <>
      <SiteHeader config={config} />
      <main className="doc" id="main">
        <header className="hero">
          <h1>{content.h1}</h1>
          <p className="lead">{richCopy(content.heroText)}</p>
        </header>
        <ContentSections sections={content.sections} headingIdPrefix="privacy" />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
