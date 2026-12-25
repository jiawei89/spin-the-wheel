import { richCopy } from "@/components/site/RichCopy";
import type { PageSection } from "@/lib/content";

export type TableSpec = {
  caption?: string;
  columns?: string[];
  rows?: { cells?: (string | number)[] }[];
};

/** The one table treatment for copy sections. Any page section (including a
 * page that renders its own section chrome) carries it the same way. */
export function SectionTable({ table }: { table?: TableSpec }) {
  if (!table || !table.rows || table.rows.length === 0) return null;
  return (
    <div className="tablewrap">
      {table.caption && <p className="tbl-caption">{richCopy(table.caption)}</p>}
      <table className="datatable">
        {table.columns && (
          <thead>
            <tr>
              {table.columns.map((column) => (
                <th key={column} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {table.rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {table.columns?.map((_, cellIndex) => {
                const cell = row.cells?.[cellIndex];
                return cellIndex === 0 ? (
                  <th key={cellIndex} scope="row">
                    {cell === undefined ? "" : richCopy(String(cell))}
                  </th>
                ) : (
                  <td key={cellIndex}>{cell === undefined ? "" : richCopy(String(cell))}</td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Renders the approved sections of a copy page in their approved order:
 * heading, lede, image, steps, items, table, body. One visual language for
 * every page that reads as a document. A page passes its FAQ list once; the
 * section the copy gives it to (id "faq", or the last section when the page
 * has a list and no faq section) carries it.
 */
export function ContentSections({
  sections,
  headingIdPrefix,
  closing,
  faq,
  faqHeading = "Frequently asked questions",
}: {
  sections: PageSection[];
  headingIdPrefix: string;
  /** Rendered after the last section: the page's one action back to the tool. */
  closing?: React.ReactNode;
  faq?: { question: string; answer: string }[];
  faqHeading?: string;
}) {
  const faqSectionId = sections.find((s) => s.id === "faq")?.id;
  return (
    <>
      {sections.map((section: PageSection, index) => {
        const headingId = `${headingIdPrefix}-${section.id}`;
        const items = (section as { items?: { title: string; body: string; bullets?: string[] }[] }).items;
        const steps = section.steps;
        const table = (section as { table?: TableSpec }).table;
        const image = section.image;
        const isFaqSection = faq && section.id === faqSectionId;
        return (
          <section key={section.id} id={section.id} className={isFaqSection ? "notes faq" : "notes"} aria-labelledby={headingId}>
            <h2 id={headingId}>{richCopy(section.title)}</h2>
            {(section as { callout?: string }).callout && (
              <p className="direct-answer">{richCopy((section as { callout?: string }).callout!)}</p>
            )}
            {section.body && <p className="notes-lede">{richCopy(section.body)}</p>}
            {image && (
              <figure className="photocards">
                <img src={image.src} alt={image.alt} loading="lazy" />
                {(image.caption || image.credit) && (
                  <figcaption>
                    {image.caption ? richCopy(image.caption) : null}
                    {image.credit && image.sourceUrl ? (
                      <>
                        {" "}
                        <a href={image.sourceUrl} target="_blank" rel="noopener noreferrer">
                          {image.credit}
                        </a>
                      </>
                    ) : image.credit ? (
                      <> {image.credit}</>
                    ) : null}
                  </figcaption>
                )}
              </figure>
            )}
            {steps && (
              <ol className="steps">
                {steps.map((step) => (
                  <li key={step.title}>
                    <strong>{step.title}</strong>
                    <p>{richCopy(step.body)}</p>
                    {step.bullets && step.bullets.length > 0 && (
                      <ul className="sublist">
                        {step.bullets.map((bullet) => (
                          <li key={bullet}>{richCopy(bullet)}</li>
                        ))}
                      </ul>
                    )}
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
                      {item.bullets && item.bullets.length > 0 && (
                      <ul className="sublist">
                        {item.bullets.map((bullet) => (
                          <li key={bullet}>{richCopy(bullet)}</li>
                        ))}
                      </ul>
                    )}
                    </li>
                  );
                })}
              </ul>
            )}
            {table && <SectionTable table={table} />}
            {isFaqSection && (
              <ol className="faqlist">
                {faq!.map((item) => (
                  <li key={item.question}>
                    <details>
                      <summary>{item.question}</summary>
                      <p>{richCopy(item.answer)}</p>
                    </details>
                  </li>
                ))}
              </ol>
            )}
          </section>
        );
      })}
      {faq && !faqSectionId && (
        <section className="notes faq" id="faq" aria-labelledby={`${headingIdPrefix}-faq`}>
          <h2 id={`${headingIdPrefix}-faq`}>{faqHeading}</h2>
          <ol className="faqlist">
            {faq.map((item) => (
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
      {closing}
    </>
  );
}
