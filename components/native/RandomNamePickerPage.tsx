import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { siteConfig, findRoute } from "@/lib/site-config";
import { richCopy } from "@/components/site/RichCopy";
import { ContentSections } from "@/components/site/ContentSections";
import type { PageSection } from "@/lib/content";
import content from "@/content/random-name-picker.json";

type Item = { title: string; body: string };

const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

const LEAD_SECTION_IDS = ["definition", "example", "ways-to-draw", "classroom"];

export default function RandomNamePickerPage() {
  const config = siteConfig;
  const lastModified = findRoute("/random-name-picker/")?.lastModified;
  const updated = lastModified
    ? { iso: lastModified, label: UPDATED_FORMAT.format(new Date(lastModified)) }
    : null;
  const section = (id: string) => content.sections.find((s) => s.id === id);
  const howItWorks = section("how-it-works");
  const useCases = section("use-cases");
  const hat = section("hat");
  const alternatives = section("alternatives");
  const fairness = section("fairness");
  const faq = section("faq");
  const closing = section("start-spinning");
  const leadSections = content.sections.filter((s) =>
    (LEAD_SECTION_IDS as readonly string[]).includes(s.id)
  ) as unknown as PageSection[];

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="wrap">
        <section className="hero narrow">
          <h1>{content.h1}</h1>
        </section>

        <div id="tool" className="handoff">
          <a className="btn-primary" href={content.ctas[0].href}>
            {content.ctas[0].label}
          </a>
        </div>

        <article>
        <p className="lead under-tool">{richCopy(content.heroText)}</p>

        {updated && (
          <p className="page-updated">
            Last updated:{" "}
            <time dateTime={updated.iso}>{updated.label}</time>
          </p>
        )}

        {leadSections.length > 0 && (
          <ContentSections sections={leadSections} headingIdPrefix="rnp" />
        )}

        {howItWorks && (
          <section className="notes" id="how-it-works" aria-labelledby="rnp-how">
            <h2 id="rnp-how">{richCopy(howItWorks.title)}</h2>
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
          <section className="band" id="use-cases" aria-labelledby="rnp-use">
            <h2 id="rnp-use">{richCopy(useCases.title)}</h2>
            <p className="band-lede">{richCopy(useCases.body)}</p>
            <div className="photocards">
              <figure>
                <img src="/images/raffle-drum.png" alt="A raffle drum full of numbered tickets" loading="lazy" />
                <figcaption>Giveaway draws: run the pick on screen so entrants watch the wheel choose.</figcaption>
              </figure>
            </div>
            <ul className="itemgrid">
              {(useCases.items ?? []).map((item: Item) => (
                <li key={item.title}>
                  <strong>{item.title}</strong>
                  <p>{richCopy(item.body)}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {hat && (
          <section className="notes" id="hat" aria-labelledby="rnp-hat">
            <h2 id="rnp-hat">{richCopy(hat.title)}</h2>
            <p className="notes-lede">{richCopy(hat.body)}</p>
            <ul className="itemgrid">
              {((hat.items ?? []) as Item[]).map((item) => (
                <li key={item.title}>
                  <strong>{item.title}</strong>
                  <p>{richCopy(item.body)}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {alternatives && (
          <section className="notes" id="alternatives" aria-labelledby="rnp-alt">
            <h2 id="rnp-alt">{richCopy(alternatives.title)}</h2>
            <p className="notes-lede">{richCopy(alternatives.body)}</p>
            <ul className="itemgrid">
              {((alternatives.items ?? []) as Item[]).map((item) => (
                <li key={item.title}>
                  <strong>{item.title}</strong>
                  <p>{richCopy(item.body)}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {fairness && (
          <section className="notes" id="fairness" aria-labelledby="rnp-fair">
            <h2 id="rnp-fair">{richCopy(fairness.title)}</h2>
            <p className="notes-lede">{richCopy(fairness.body)}</p>
            <ul className="itemgrid">
              {((fairness.items ?? []) as Item[]).map((item) => (
                <li key={item.title}>
                  <strong>{item.title}</strong>
                  <p>{richCopy(item.body)}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {faq && (
          <section className="faq" id="faq" aria-labelledby="rnp-faq">
            <h2 id="rnp-faq">{richCopy(faq.title)}</h2>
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
          <section className="closing" id="start-spinning" aria-labelledby="rnp-close">
            <h2 id="rnp-close">{richCopy(closing.title)}</h2>
            <p>{richCopy(closing.body)}</p>
            <a className="btn-primary closingbtn" href="/">
              Spin the wheel now
            </a>
          </section>
        )}
          </article>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
