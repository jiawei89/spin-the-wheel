import { richCopy } from "@/components/site/RichCopy";
import type { PageSection } from "@/lib/content";

type TableSpec = {
  caption?: string;
  columns?: string[];
  rows?: { cells?: (string | number)[]; observedAt?: string }[];
  lastCheckedAt?: string;
};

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
        const items = (section as { items?: { title: string; body: string }[] }).items;
        const steps = section.steps;
        const table = (section as { table?: TableSpec }).table;
        const checkedAt =
          table?.lastCheckedAt ?? [...(table?.rows ?? [])].reverse().find((r) => r.observedAt)?.observedAt;
        const image = section.image;
        const isFaqSection = faq && section.id === faqSectionId;
        return (
          <section key={section.id} className={isFaqSection ? "notes faq" : "notes"} aria-labelledby={headingId}>
            <h2 id={headingId}>{richCopy(section.title)}</h2>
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
                  </li>
                ))}
              </ol>
            )}
            {items && (
              <ul className="points">
                {items.map((item) => (
                  <li key={item.title}>
                    <strong>{richCopy(item.title)}</strong>
                    <p>{richCopy(item.body)}</p>
                  </li>
                ))}
              </ul>
            )}
            {table && table.rows && table.rows.length > 0 && (
              <div className="tablewrap">
                {table.caption && <p className="table-caption">{richCopy(table.caption)}</p>}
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
                              {row.observedAt && row.observedAt !== checkedAt && (
                                <span className="smallprint">
                                  {" "}
                                  updated{" "}
                                  <time dateTime={String(row.observedAt)}>
                                    {String(row.observedAt).slice(0, 10)}
                                  </time>
                                </span>
                              )}
                            </th>
                          ) : (
                            <td key={cellIndex}>{cell === undefined ? "" : richCopy(String(cell))}</td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {checkedAt && (
                  <p className="smallprint">
                    Checked <time dateTime={String(checkedAt)}>{String(checkedAt).slice(0, 10)}</time>
                  </p>
                )}
              </div>
            )}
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
        <section className="notes faq" aria-labelledby={`${headingIdPrefix}-faq`}>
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
