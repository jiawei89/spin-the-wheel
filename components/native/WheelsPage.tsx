import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { richCopy } from "@/components/site/RichCopy";
import { ContentSections } from "@/components/site/ContentSections";
import content from "@/content/wheels.json";

/**
 * /wheels/ — the hub of the thirteen preset wheels. The visitor came to pick
 * a wheel, so the grid of wheels comes first; how-to-use and the directory
 * table follow.
 */
export function WheelsPage() {
  const config = siteConfig;
  const browse = content.sections.find((section) => section.id === "browse");
  const browseItems = (browse as { items?: { title: string; body: string }[] } | undefined)?.items ?? [];
  const rest = content.sections.filter((section) => section.id !== "browse");
  const faq = content.faq ?? [];

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <header className="hero">
          <h1>{content.h1}</h1>
          <p className="lead">{richCopy(content.heroText)}</p>
          {content.ctas.map((cta) => (
            <p className="closing-actions" key={cta.href}>
              <a className={cta.primary ? "btn btn-primary" : "btn btn-secondary"} href={cta.href}>
                {cta.label}
              </a>
            </p>
          ))}
        </header>

        {browse && (
          <section className="notes" id={browse.id} aria-labelledby="wheels-browse">
            <h2 id="wheels-browse">{richCopy(browse.title)}</h2>
            {browse.body && <p className="notes-lede">{richCopy(browse.body)}</p>}
            <ul className="wheelgrid">
              {browseItems.map((item) => (
                <li className="wheelcard" key={item.title}>
                  <strong>{richCopy(item.title)}</strong>
                  <p>{richCopy(item.body)}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <ContentSections sections={rest} headingIdPrefix="wheels" />

        {faq.length > 0 && (
          <section className="notes" aria-labelledby="wheels-faq">
            <h2 id="wheels-faq">Preset wheel questions</h2>
            <dl className="faq">
              {faq.map((entry) => (
                <div key={entry.question}>
                  <dt>{richCopy(entry.question)}</dt>
                  <dd>{richCopy(entry.answer)}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
