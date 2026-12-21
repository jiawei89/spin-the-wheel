import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { siteConfig, findRoute } from "@/lib/site-config";
import { TeamGeneratorTool } from "@/components/native/TeamGeneratorTool";
import { TEAM_STRINGS } from "@/lib/ui-strings";
import { richCopy } from "@/components/site/RichCopy";
import { ContentSections } from "@/components/site/ContentSections";
import content from "@/content/random-team-generator.json";

const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

/** /random-team-generator/ — names in, teams out via elimination spins; approved copy below. */
export default function RandomTeamGeneratorPage() {
  const config = siteConfig;
  const lastModified = findRoute("/random-team-generator/")?.lastModified;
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
            <p className="lead">
              Paste a list, set the number of teams, and get balanced groups in one click — free, no sign-up.
            </p>
          </section>

          <div id="tool">
            <TeamGeneratorTool strings={TEAM_STRINGS} />
          </div>

          <p className="lead under-tool">{richCopy(content.heroText)}</p>
          {updated && (
            <p className="page-updated">
              Last updated: <time dateTime={updated.iso}>{updated.label}</time>
            </p>
          )}

          <ContentSections
            sections={content.sections}
            headingIdPrefix="rtg"
            faq={content.faq}
            closing={
              <section className="closing" aria-labelledby="rtg-closing">
                <h2 id="rtg-closing">Set your teams tonight</h2>
                <p>
                  Paste the roster, set how many teams you need, and press Generate — every name lands on exactly one
                  team, drawn by crypto-grade randomness, with sizes within one of each other.
                </p>
                <a className="btn-primary closingbtn" href="#tool">
                  Generate your teams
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
