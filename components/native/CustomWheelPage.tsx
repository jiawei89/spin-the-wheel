import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { richCopy } from "@/components/site/RichCopy";
import { ContentSections } from "@/components/site/ContentSections";
import content from "@/content/custom-wheel.json";

/** /custom-wheel/ — how to build your own wheel from your own list. */
export function CustomWheelPage() {
  const config = siteConfig;
  const faq = content.faq ?? [];
  return (
    <>
      <SiteHeader config={config} />
      <main className="doc" id="main">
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
        <ContentSections sections={content.sections} headingIdPrefix="custom-wheel" />
        {faq.length > 0 && (
          <section className="notes" aria-labelledby="custom-wheel-faq">
            <h2 id="custom-wheel-faq">Custom wheel questions</h2>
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
