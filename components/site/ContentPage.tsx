import type { ReactNode } from "react";

import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { richCopy } from "@/components/site/RichCopy";
import type { PageContent, PageSection } from "@/lib/content";

type Item = { title: string; body: string };
type TableRow = { cells: (string | number)[]; observedAt?: string };

type TableShape = {
  caption?: string;
  columns?: string[];
  rows?: TableRow[];
};

type SectionShape = PageSection & {
  items?: Item[];
  table?: TableShape;
};

function DataTable({ table }: { table: TableShape }) {
  const rows = table.rows ?? [];
  const checked = rows.find((r) => r.observedAt)?.observedAt;
  return (
    <div className="tablewrap">
      <table className="datatable">
        {table.caption && <caption>{table.caption}</caption>}
        <thead>
          <tr>
            {(table.columns ?? []).map((c) => (
              <th key={c} scope="col">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.cells.map((cell, j) => (
                <td key={j}>{j === 0 ? <strong>{cell}</strong> : cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {checked && (
        <p className="smallprint">
          Checked <time dateTime={String(checked)}>{String(checked).slice(0, 10)}</time>
        </p>
      )}
    </div>
  );
}

/**
 * Shared renderer for the pages that carry the approved copy without a tool:
 * hero, the sections in order, the FAQ, and an optional closing block.
 * An override maps a section id to hand-built markup (pricing plans).
 */
export function ContentPageBody({
  content,
  headingIdPrefix,
  closing,
  override,
}: {
  content: PageContent;
  headingIdPrefix: string;
  closing?: ReactNode;
  override?: Record<string, ReactNode>;
}) {
  const faq = content.faq ?? [];
  return (
    <>
      <SiteHeader config={siteCfg} />
      <main id="main">
        <div className="wrap">
        <section className="hero narrow">
          <h1>{content.h1}</h1>
          {content.heroText && <p className="lead">{richCopy(content.heroText)}</p>}
        </section>
        {content.sections.map((raw, index) => {
          const section = raw as SectionShape;
          if (override?.[section.id]) {
            return (
              <section key={section.id} id={section.id} className="notes" aria-labelledby={`${headingIdPrefix}-${section.id}`}>
                <h2 id={`${headingIdPrefix}-${section.id}`}>{richCopy(section.title)}</h2>
                {section.body && <p className="notes-lede">{richCopy(section.body)}</p>}
                {override[section.id]}
              </section>
            );
          }
          return (
            <section key={section.id} id={section.id} className="notes" aria-labelledby={`${headingIdPrefix}-${section.id}`}>
              <h2 id={`${headingIdPrefix}-${section.id}`}>{richCopy(section.title)}</h2>
              {section.body && <p className="notes-lede">{richCopy(section.body)}</p>}
              {section.steps && (
                <ol className="steps">
                  {section.steps.map((step) => (
                    <li key={step.title}>
                      <strong>{step.title}</strong>
                      <p>{richCopy(step.body)}</p>
                    </li>
                  ))}
                </ol>
              )}
              {section.items && (
                <ul className="points">
                  {section.items.map((item) => (
                    <li key={item.title}>
                      <strong>{item.title}</strong>
                      <p>{richCopy(item.body)}</p>
                    </li>
                  ))}
                </ul>
              )}
              {section.table && <DataTable table={section.table} />}
              {section.id === "faq" && faq.length > 0 && (
                <div className="faqlist">
                  {faq.map((q) => (
                    <details key={q.question}>
                      <summary>{q.question}</summary>
                      <p>{richCopy(q.answer)}</p>
                    </details>
                  ))}
                </div>
              )}
            </section>
          );
        })}
        {faq.length > 0 && !content.sections.some((s) => s.id === "faq") && (
          <section className="notes" aria-labelledby={`${headingIdPrefix}-faq`}>
            <h2 id={`${headingIdPrefix}-faq`}>Questions people ask</h2>
            <div className="faqlist">
              {faq.map((q) => (
                <details key={q.question}>
                  <summary>{q.question}</summary>
                  <p>{richCopy(q.answer)}</p>
                </details>
              ))}
            </div>
          </section>
        )}
        {closing && (
          <section className="closing" aria-label="Back to the wheel">
            {closing}
          </section>
        )}
        </div>
      </main>
      <SiteFooter config={siteCfg} />
    </>
  );
}

import { siteConfig as siteCfg } from "@/lib/site-config";
