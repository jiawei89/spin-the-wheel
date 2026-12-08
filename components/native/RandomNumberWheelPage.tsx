import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { richCopy } from "@/components/site/RichCopy";
import content from "@/content/random-number-wheel.json";

type Item = { title: string; body: string };
type Row = (string | number)[][];

export default function RandomNumberWheelPage() {
  const config = siteConfig;
  const section = (id: string) => content.sections.find((s) => s.id === id);
  const howItWorks = section("how-it-works");
  const useCases = section("use-cases");
  const rangeExamples = section("range-examples");
  const fairness = section("fairness");
  const faq = section("faq");
  const closing = section("start-spinning");

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="wrap">
        <section className="hero narrow">
          <h1>{content.h1}</h1>
          <p className="lead">{richCopy(content.heroText)}</p>
        </section>

        <div id="tool">
          <WheelTool
            toolId="number-wheel"
            strings={WHEEL_STRINGS}
            defaultMode="range"
            defaultMin={1}
            defaultMax={100}
          />
        </div>

        {howItWorks && (
          <section className="notes" aria-labelledby="rnw-how">
            <h2 id="rnw-how">{richCopy(howItWorks.title)}</h2>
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

        {rangeExamples && (
          <section className="band" aria-labelledby="rnw-range">
            <h2 id="rnw-range">{richCopy(rangeExamples.title)}</h2>
            <p className="band-lede">{richCopy(rangeExamples.body)}</p>
            <div className="tablewrap">
              <table className="datatable">
                <thead>
                  <tr>
                    {((rangeExamples.table?.columns ?? []) as string[]).map((col, j) => (
                      <th key={j} scope="col">{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {((rangeExamples.table?.rows ?? []) as { cells: string[] }[]).map((row, i) => (
                    <tr key={i}>
                      {row.cells.map((cell, j) => <td key={j}>{cell}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {useCases && (
          <section className="notes" aria-labelledby="rnw-use">
            <h2 id="rnw-use">{richCopy(useCases.title)}</h2>
            <p className="notes-lede">{richCopy(useCases.body)}</p>
            <div className="photocards">
              <figure>
                <img src="/images/classroom-raised-hands.png" alt="Students raising their hands in a classroom" loading="lazy" />
                <figcaption>Classroom picks: students call out a range, the wheel answers.</figcaption>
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

        {fairness && (
          <section className="notes" aria-labelledby="rnw-fair">
            <h2 id="rnw-fair">{richCopy(fairness.title)}</h2>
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
          <section className="faq" aria-labelledby="rnw-faq">
            <h2 id="rnw-faq">{richCopy(faq.title)}</h2>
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
          <section className="closing" aria-labelledby="rnw-close">
            <h2 id="rnw-close">{richCopy(closing.title)}</h2>
            <p>{richCopy(closing.body)}</p>
            <a className="btn-primary closingbtn" href="#tool">
              Spin the wheel
            </a>
          </section>
        )}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
