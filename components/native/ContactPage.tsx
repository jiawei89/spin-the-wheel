import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { richCopy } from "@/components/site/RichCopy";
import { ContentSections } from "@/components/site/ContentSections";
import { ContactForm } from "@/components/site/ContactForm";
import content from "@/content/contact.json";

/** /contact/ — the form is where the eye lands; what to write guides it. */
export function ContactPage() {
  const config = siteConfig;
  const writeUp = content.sections.find((section) => section.id === "what-to-write");
  const rest = content.sections.filter((section) => section.id !== "what-to-write");
  const primaryCta = content.ctas.find((cta) => cta.primary) ?? content.ctas[0];

  return (
    <>
      <SiteHeader config={config} />
      <main className="doc" id="main">
        <header className="hero">
          <h1>{content.h1}</h1>
          <p className="lead">{richCopy(content.heroText)}</p>
        </header>

        <ContactForm submitLabel={primaryCta?.label ?? "Send message"} />

        {writeUp && (
          <section className="notes" id={writeUp.id} aria-labelledby="contact-write">
            <h2 id="contact-write">{richCopy(writeUp.title)}</h2>
            {writeUp.body && <p className="notes-lede">{richCopy(writeUp.body)}</p>}
            {writeUp.items && (
              <ul className="points">
                {writeUp.items.map((item) => (
                  <li key={item.title}>
                    <strong>{richCopy(item.title)}</strong>
                    <p>{richCopy(item.body)}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <ContentSections sections={rest} headingIdPrefix="contact" />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
