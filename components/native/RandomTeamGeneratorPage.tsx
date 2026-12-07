import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { richCopy } from "@/components/site/RichCopy";
import content from "@/content/random-team-generator.json";

type Item = { title: string; body: string };

export default function RandomTeamGeneratorPage() {
  const config = siteConfig;
  const section = (id: string) => content.sections.find((s) => s.id === id);
  const howItWorks = section("how-it-works");
  const fairTeams = section("fair-teams");
  const whereItFits = section("where-it-fits");

  const image = fairTeams?.image as
    | { src: string; alt: string; caption: string; credit: string; sourceUrl: string }
    | undefined;

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <section className="hero narrow">
          <h1>{content.h1}</h1>
          <p className="lead">{richCopy(content.heroText)}</p>
        </section>

        <div id="tool">
          <WheelTool
            toolId="wheel-spinner"
            strings={WHEEL_STRINGS}
            modes={["entries"]}
            defaultMode="entries"
            defaultEntries={"Maya\nLeo\nPriya\nSam\nAisha\nDiego\nNoah\nFreya"}
          />
        </div>

        {howItWorks && (
          <section className="notes" aria-labelledby="rtg-how">
            <h2 id="rtg-how">{richCopy(howItWorks.title)}</h2>
            <p className="notes-lede">{richCopy(howItWorks.body)}</p>
            <ol className="steps">
              {(howItWorks.steps ?? []).map((step) => (
                <li key={step.title}>
                  <strong>{step.title}</strong>
                  <p>{richCopy(step.body)}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {fairTeams && (
          <section className="band" aria-labelledby="rtg-fair">
            <h2 id="rtg-fair">{richCopy(fairTeams.title)}</h2>
            <p className="band-lede">{richCopy(fairTeams.body)}</p>
            {image && (
              <figure className="photocards">
                <img src={image.src} alt={image.alt} loading="lazy" />
                <figcaption>
                  {richCopy(image.caption)}{" "}
                  <a href={image.sourceUrl} target="_blank" rel="noopener noreferrer">
                    {image.credit}
                  </a>
                </figcaption>
              </figure>
            )}
          </section>
        )}

        {whereItFits && (
          <section className="notes" aria-labelledby="rtg-where">
            <h2 id="rtg-where">{richCopy(whereItFits.title)}</h2>
            <p className="notes-lede">{richCopy(whereItFits.body)}</p>
            <ul className="itemgrid">
              {(whereItFits.items ?? []).map((item: Item) => (
                <li key={item.title}>
                  <strong>{item.title}</strong>
                  <p>{richCopy(item.body)}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="closing" aria-labelledby="rtg-close">
          <h2 id="rtg-close">Set your teams tonight</h2>
          <p>
            Paste the roster, pick “Remove the winner each spin”, and every spin fills the next place on a team — the
            same draw a name wheel gives, one pick at a time.
          </p>
          <a className="btn-primary closingbtn" href="#tool">
            Build your team wheel
          </a>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
