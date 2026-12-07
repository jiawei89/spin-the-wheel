// /random-name-picker/ — the wheel already set up for picking names. Same
// family as /random-team-generator/: shared chrome, the browser wheel engine
// with its default sample list (names), the page's frozen sections and FAQ,
// plus a related-tools link back to the team generator.
import { findRoute, siteConfig } from "@/lib/site-config";
import { loadPageContent } from "@/lib/content-loader";
import { uiStringsFor, splitLede } from "@/lib/ui-strings";
import PageDocument from "@/components/site/PageDocument";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { SectionStack } from "@/components/site/Sections";
import WheelSpinner from "@/components/native/WheelSpinner";

export default async function RandomNamePickerPage() {
  const route = findRoute("/random-name-picker/") ?? siteConfig.routes[0];
  const content = await loadPageContent(route.contentKey, route);
  const t = uiStringsFor(siteConfig.language || "en");
  const [ledeFirst, ledeRest] = splitLede(content.heroText);
  return (
    <PageDocument route={route} content={content}>
      <SiteHeader config={siteConfig} t={t} />
      <main id="main" className="page-main">
        <div className="headline">
          <h1>{content.h1}</h1>
          <p className="lede">{ledeFirst}</p>
        </div>
        <WheelSpinner t={t} />
        {ledeRest ? <p className="afterstage">{ledeRest}</p> : null}
        <SectionStack sections={content.sections ?? []} faq={content.faq} />
        <nav className="related-wheels" aria-label="Related tools">
          <h2>Related tools</h2>
          <ul className="related-list">
            <li>
              <a href="/random-team-generator/">Random team generator</a>
            </li>
            <li>
              <a href="/wheels/">Preset wheels</a>
            </li>
          </ul>
        </nav>
      </main>
      <SiteFooter config={siteConfig} t={t} />
    </PageDocument>
  );
}
