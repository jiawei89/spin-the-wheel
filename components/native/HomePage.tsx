import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool, type WheelPreset } from "@/components/native/WheelTool";
import { richCopy } from "@/components/site/RichCopy";
import content from "@/content/home.json";

const HOME_PRESETS: WheelPreset[] = [
  { id: "yes-no", label: "Yes / No", mode: "entries", entries: "Yes\nNo" },
  { id: "dice", label: "Dice 1–6", mode: "range", min: 1, max: 6 },
  { id: "coin", label: "Coin flip", mode: "entries", entries: "Heads\nTails" },
  { id: "letters", label: "Letters A–Z", mode: "entries", entries: "A\nB\nC\nD\nE\nF\nG\nH\nI\nJ\nK\nL\nM\nN\nO\nP\nQ\nR\nS\nT\nU\nV\nW\nX\nY\nZ" },
  { id: "food", label: "What to eat", mode: "entries", entries: "Pizza\nSushi\nTacos\nBurgers\nSalad\nNoodles" },
];

// The letters A–Z preset spins for a letter, not a number: map the range
// 1–26 onto A–Z in the panel copy.
export default function HomePage() {
  const config = siteConfig;
  const hero = content.hero;
  const sections = content.sections;
  const section = (id: string) => sections.find((s) => s.id === id);
  const howItWorks = section("how-it-works");
  const useCases = section("use-cases");
  const features = section("features");
  const faq = section("faq");
  const closing = section("start-spinning");

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="wrap">
        <section className="hero">
          <h1>{content.h1}</h1>
          <p className="lead">{richCopy(content.heroText)}</p>
        </section>

        <div id="tool">
          <WheelTool
            toolId="wheel-spinner"
            strings={WHEEL_STRINGS}
            presets={HOME_PRESETS}
            defaultEntries={"Maya\nLeo\nPriya\nSam\nAisha\nDiego"}
          />
        </div>

        {howItWorks && (
          <section className="notes" aria-labelledby="how-h">
            <h2 id="how-h">{richCopy(howItWorks.title)}</h2>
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

        {useCases && (
          <section className="band" aria-labelledby="usecases-h">
            <h2 id="usecases-h">{richCopy(useCases.title)}</h2>
            <p className="band-lede">{richCopy(useCases.body)}</p>
            <div className="photocards">
              {hero && (
                <figure>
                  <img src={hero.src} alt={hero.alt} loading="lazy" />
                  <figcaption>
                    {richCopy(hero.caption)}{" "}
                    <a href={hero.sourceUrl} target="_blank" rel="noopener noreferrer">
                      {hero.credit}
                    </a>
                  </figcaption>
                </figure>
              )}
              <figure>
                <img src="/images/game-night.png" alt="Two women playing Monopoly with pizza and wine" loading="lazy" />
                <figcaption>Game night: let the wheel settle whose turn, which team, what next.</figcaption>
              </figure>
            </div>
            <ul className="itemgrid">
              {(useCases.items ?? []).map((item) => (
                <li key={item.title}>
                  <strong>{item.title}</strong>
                  <p>{richCopy(item.body)}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {features && (
          <section className="featuregrid" aria-labelledby="features-h">
            <h2 id="features-h">{richCopy(features.title)}</h2>
            <p className="notes-lede">{richCopy(features.body)}</p>
            <ul className="itemgrid">
              {(features.items ?? []).map((item) => (
                <li key={item.title}>
                  <strong>{item.title}</strong>
                  <p>{richCopy(item.body)}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {faq && (
          <section className="faq" aria-labelledby="faq-h">
            <h2 id="faq-h">{richCopy(faq.title)}</h2>
            <p className="notes-lede">{richCopy(faq.body)}</p>
            <ol className="faqlist">
              {(content.faq ?? []).map((item) => (
                <li key={item.question}>
                  <details>
                    <summary>{item.question}</summary>
                    <p>{richCopy(item.answer)}</p>
                  </details>
                </li>
              ))}
            </ol>
          </section>
        )}

        {closing && (
          <section className="closing" aria-labelledby="closing-h">
            <h2 id="closing-h">{richCopy(closing.title)}</h2>
            <p>{richCopy(closing.body)}</p>
            <a className="btn-primary closingbtn" href="#tool">
              Spin the wheel now
            </a>
          </section>
        )}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
