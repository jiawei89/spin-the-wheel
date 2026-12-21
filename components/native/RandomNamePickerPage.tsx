import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { siteConfig, findRoute } from "@/lib/site-config";
import { richCopy } from "@/components/site/RichCopy";
import { ContentSections, SectionTable, type TableSpec } from "@/components/site/ContentSections";
import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import type { PageSection } from "@/lib/content";
import content from "@/content/random-name-picker.json";

type Item = { title: string; body: string };

const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

const LEAD_SECTION_IDS = ["definition", "example", "ways-to-draw", "classroom"];

/** The five "automatic name picker" sections, rendered in approved order after the leads. */
const AUTO_SECTION_IDS = [
  "auto-answer",
  "auto-record",
  "auto-vs-manual",
  "auto-or-manual",
  "auto-faq",
];

/**
 * The article's one handoff into the tool: rendered after the automatic-picking
 * sections with a real call to action, so the guide teaches the task and hands
 * the reader to the wheel the moment they are ready to try it.
 */
const HANDOFF_SECTION_ID = "auto-back-to-tool";

/**
 * The same eight names the page's real automatic-draw record (17 Dec 2026)
 * was made with, so the record is reproducible on the page: paste nothing,
 * keep Remove the winner on, spin eight times, draw each name exactly once.
 */
const PICKER_DEFAULT_ENTRIES = ["Ava", "Ben", "Cara", "Deep", "Elif", "Farid", "Grace", "Hugo"].join("\n");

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
  const handoff = section(HANDOFF_SECTION_ID);
  const guideSections = content.sections.filter((s) =>
    (
      [
        "create-4-steps",
        "draw-everyone",
        "raffle-fairness",
        "roll-call",
        "common-questions-saving",
      ] as readonly string[]
    ).includes(s.id)
  ) as unknown as PageSection[];
  const leadSections = content.sections.filter((s) =>
    (LEAD_SECTION_IDS as readonly string[]).includes(s.id)
  ) as unknown as PageSection[];
  const autoSections = content.sections.filter((s) =>
    (AUTO_SECTION_IDS as readonly string[]).includes(s.id)
  ) as unknown as PageSection[];

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="wrap">
        <section className="hero narrow">
          <h1>{content.h1}</h1>
          {content.toolHint ? <p className="tool-hint">{richCopy(content.toolHint)}</p> : null}
        </section>

        <div id="tool" className="handoff">
          <WheelTool
            toolId="random-name-picker"
            strings={WHEEL_STRINGS}
            modes={["entries"]}
            defaultMode="entries"
            defaultEntries={PICKER_DEFAULT_ENTRIES}
            defaultAfterSpin="remove-winner"
          />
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

        {autoSections.length > 0 && (
          <ContentSections sections={autoSections} headingIdPrefix="rnp-auto" />
        )}

        {handoff && (
          <section className="notes" id={handoff.id} aria-labelledby="rnp-handoff">
            <h2 id="rnp-handoff">{richCopy(handoff.title)}</h2>
            <p className="notes-lede">{richCopy(handoff.body)}</p>
            <a className="btn-primary closingbtn" href="#tool">
              Spin the wheel now
            </a>
          </section>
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
            {hat.table ? (
              <SectionTable table={hat.table as TableSpec} />
            ) : (
              <ul className="itemgrid">
                {((hat.items ?? []) as Item[]).map((item) => (
                  <li key={item.title}>
                    <strong>{item.title}</strong>
                    <p>{richCopy(item.body)}</p>
                  </li>
                ))}
              </ul>
            )}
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

        {guideSections.length > 0 && (
          <ContentSections
            sections={guideSections}
            headingIdPrefix="rnp-guide"
          />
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
            <a className="btn-primary closingbtn" href="#tool">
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
