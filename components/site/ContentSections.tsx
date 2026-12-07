import { richCopy } from "@/components/site/RichCopy";
import type { PageSection } from "@/lib/content";

type TableSpec = {
  caption?: string;
  columns?: string[];
  rows?: { cells?: (string | number)[] }[];
};

/**
 * Renders the approved sections of a copy page in their approved order:
 * heading, lede, steps, items, table, body. One visual language for every
 * page that reads as a document.
 */
export function ContentSections({
  sections,
  headingIdPrefix,
  closing,
}: {
  sections: PageSection[];
  headingIdPrefix: string;
  /** Rendered after the last section: the page's one action back to the tool. */
  closing?: React.ReactNode;
}) {
  return (
    <>
      {sections.map((section: PageSection, index) => {
        const headingId = `${headingIdPrefix}-${section.id}`;
        const items = (section as { items?: { title: string; body: string }[] }).items;
        const steps = section.steps;
        const table = (section as { table?: TableSpec }).table;
        return (
          <section key={section.id} className="notes" aria-labelledby={headingId}>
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
            )}
          </section>
        );
      })}
      {closing}
    </>
  );
}
