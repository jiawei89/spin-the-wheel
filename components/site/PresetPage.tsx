import type { ReactNode } from "react";

import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { richCopy } from "@/components/site/RichCopy";
import { WHEEL_STRINGS } from "@/lib/ui-strings";
import type { PageContent, PageSection } from "@/lib/content";

type Item = { title: string; body: string };
type Row = (string | number)[][];
type Updated = { iso: string; label: string };

/**
 * Generic renderer for the pages the drafts drew in one shared shape: a tool
 * block first, then the approved sections in order, the FAQ, and a closing
 * section whose one action goes back to this page's tool.
 */
export function PresetPageBody({
  content,
  tool,
  children,
  headingIdPrefix,
  updated,
}: {
  content: PageContent;
  /** The page's tool, when it has one. Pages without a tool pass children. */
  tool?: ReactNode;
  children?: ReactNode;
  headingIdPrefix: string;
  /** The page's last-updated marker, when its route commits one. */
  updated?: Updated | null;
}) {
  const config = siteConfig;
  const sections = content.sections.filter((s) => !s.afterFaq);
  const afterFaqSections = content.sections.filter((s) => s.afterFaq);
  const faq = content.faq ?? [];
  const lastId = sections[sections.length - 1]?.id;

  const renderSection = (section: PageSection, index: number) => {
    const headingId = `${headingIdPrefix}-${section.id}`;
    const isClosing = section.id === "spin-now";
    const items = (section as { items?: Item[] }).items;
    const steps = section.steps;
    const rows = (section as { rows?: Row[] }).rows;
    const tableHead = (section as { tableHead?: string[] }).tableHead;
    return (
      <section
        key={section.id}
        id={section.id}
        className={isClosing ? "closing" : "notes"}
        aria-labelledby={headingId}
      >
        {(section.anchors ?? []).map((anchor) => (
          <span key={anchor} id={anchor} aria-hidden="true" className="anchor-target" />
        ))}
        <h2 id={headingId}>{richCopy(section.title)}</h2>
        {section.body && <p className="notes-lede">{richCopy(section.body)}</p>}
        {steps && (
          <ol className="steps">
            {steps.map((step) => (
              <li key={step.title}>
                <strong>{step.title}</strong>
                <p>{richCopy(step.body)}</p>
              </li>
            ))}
          </ol>
        )}
        {items && (
          <ul className="points">
            {items.map((item) => {
              const units = item.body
                ? item.body
                    .split(/(?<=[.!?])\s+(?=[A-Z\[])/)
                    .map((unit) => unit.trim())
                    .filter(Boolean)
                : [];
              return (
                <li key={item.title}>
                  <strong>{richCopy(item.title)}</strong>
                  {units.length > 1 ? (
                    <ul className="sublist">
                      {units.map((unit, i) => (
                        <li key={i}>{richCopy(unit)}</li>
                      ))}
                    </ul>
                  ) : (
                    <p>{richCopy(item.body)}</p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {rows && (
          <div className="tablewrap">
            <table className="datatable">
              {tableHead && (
                <thead>
                  <tr>{tableHead.map((h) => <th key={h} scope="col">{h}</th>)}</tr>
                </thead>
              )}
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) => (
                      <td key={j}>{richCopy(String(cell))}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {isClosing && (
          <p className="closing-actions">
            <a className="btn btn-primary" href="#tool">
              {WHEEL_STRINGS.spinNow}
            </a>
          </p>
        )}
      </section>
    );
  };

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <section className="hero narrow">
          <h1>{content.h1}</h1>
          {content.toolHint ? <p className="tool-hint">{richCopy(content.toolHint)}</p> : null}
          {updated && (
            <p className="page-updated">
              Last updated:{" "}
              <time dateTime={updated.iso}>{updated.label}</time>
            </p>
          )}
          <p className="lead">{richCopy(content.heroText)}</p>
        </section>

        <div id="tool">{tool ?? children}</div>

        {sections.map(renderSection)}

        {faq.length > 0 && (
          <section className="notes faq" aria-labelledby={`${headingIdPrefix}-faq`}>
            {(content.faqAnchors ?? []).map((anchor) => (
              <span key={anchor} id={anchor} aria-hidden="true" className="anchor-target" />
            ))}
            <h2 id={`${headingIdPrefix}-faq`}>Frequently asked questions</h2>
            <dl className="faq-list">
              {faq.map((qa) => (
                <div key={qa.question}>
                  <dt>{qa.question}</dt>
                  <dd>{richCopy(qa.answer)}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        {afterFaqSections.map((section) => renderSection(section, 0))}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
