import { Fragment } from "react";
import { siteConfig } from "@/lib/site-config";
import { loadPageContent } from "@/lib/content-loader";
import { uiStringsFor, splitLede, formatMessage, type UiStrings } from "@/lib/ui-strings";
import PageDocument from "@/components/site/PageDocument";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { RichText } from "@/components/site/RichText";
import WheelSpinner from "@/components/native/WheelSpinner";
import ContactForm from "@/components/native/ContactForm";

/** The home's other instruments, one compact band apiece: the team splitter
 *  splits here and the contact form sends here, each mounted with
 *  ownsState={false} so the wheel stays the owner of the document state
 *  machine. The fairness audit runs inside the wheel card above (one audit
 *  control per route); this band links to the full randomness page. */
function FairnessBand({ t }: { t: UiStrings }) {
  return (
    <div className="band">
      <h2>{t.fairnessTryTitle}</h2>
      <p className="section-lede">{t.fairnessTryLede}</p>
      <p className="band-more">
        <a className="quiet-link" href="/randomness/">
          {t.fairnessTryLink}
        </a>
      </p>
    </div>
  );
}

function TeamBand({ t }: { t: UiStrings }) {
  return (
    <div className="band">
      <h2>{t.teamBandTitle}</h2>
      <p className="section-lede">{t.teamBandLede}</p>
      <p className="band-more">
        <a className="quiet-link" href="/random-team-generator/">
          {t.teamBandLink}
        </a>
      </p>
    </div>
  );
}

function ContactBand({ t }: { t: UiStrings }) {
  return (
    <div className="band">
      <h2>{t.contactBandTitle}</h2>
      <p className="section-lede">{t.contactBandLede}</p>
      <ContactForm t={t} ownsState={false} />
    </div>
  );
}

export default async function HomePage() {
  const route = siteConfig.routes.find((r) => r.path === "/") ?? siteConfig.routes[0];
  const content = await loadPageContent(route.contentKey, route);
  const t = uiStringsFor(siteConfig.language || "en");
  const secondaryCta = content.ctas.find((c) => !c.primary) ?? content.ctas[1];
  const faqSection = content.sections.find((s) => s.id === "faq");
  const [ledeFirst, ledeRest] = splitLede(content.heroText);

  return (
    <PageDocument route={route} content={content}>
      <SiteHeader config={siteConfig} t={t} />
      <main id="main" className="page-main">
        <div className="headline">
          <h1>{content.h1}</h1>
          <p className="lede">{ledeFirst}</p>
          {secondaryCta ? (
            secondaryCta.action === "checkout" || secondaryCta.href.startsWith("/api/pay/checkout") ? (
              <div className="cta-row">
                <a
                  className="btn-secondary cta-button"
                  href={secondaryCta.href}
                  data-shipsite-checkout="true"
                  data-shipsite-cta="checkout"
                  data-shipsite-moment="page"
                  data-shipsite-offer="plus-intro"
                  data-shipsite-variant="home_hero"
                  data-product={secondaryCta.product ?? "plus"}
                >
                  {secondaryCta.label}
                </a>
              </div>
            ) : (
              <div className="cta-row">
                <a className="quiet-link" href={secondaryCta.href}>
                  {secondaryCta.label}
                </a>
              </div>
            )
          ) : null}
        </div>

        <div id="tool">
          <WheelSpinner t={t} />
        </div>

        {ledeRest ? <p className="afterstage">{ledeRest}</p> : null}

        {content.sections.map((section) => {
          if (section.id === "faq") {
            return (
              <section className="section" id="faq" key="faq">
                <h2>{section.title}</h2>
                <div className="section-body">
                  <RichText text={section.body} />
                </div>
                <div className="faq-list">
                  {(content.faq ?? []).map((f) => (
                    <details key={f.question}>
                      <summary>{f.question}</summary>
                      <div className="faq-a">
                        <RichText text={f.answer} />
                      </div>
                    </details>
                  ))}
                </div>
              </section>
            );
          }
          if (section.id === "how-it-works" && section.steps?.length) {
            return (
              <section className="section split" id={section.id} key={section.id}>
                <div className="split-copy">
                  <h2>{section.title}</h2>
                  <div className="section-body">
                    <RichText text={section.body} />
                  </div>
                  <ol className="steps-list">
                    {section.steps.map((step, i) => (
                      <li key={step.title}>
                        <span className="step-no" aria-hidden="true">
                          {i + 1}.
                        </span>
                        <div>
                          <h3>{step.title}</h3>
                          <RichText text={step.body} />
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
                <figure className="split-figure">
                  <svg viewBox="0 0 420 340" role="img" aria-label="Diagram of the wheel: your entries become segments, the spin slows for two to five seconds, and the winner fills the card">
                    <polygon points="210,14 196,44 224,44" fill="var(--accent)" stroke="var(--background)" strokeWidth="2" />
                    <g transform="translate(210 178)">
                      <circle r="132" fill="var(--surface-raised)" />
                      <path d="M 0 -132 A 132 132 0 0 1 114.3 -66 L 0 0 Z" fill="var(--accent)" />
                      <path d="M 114.3 -66 A 132 132 0 0 1 114.3 66 L 0 0 Z" fill="var(--secondary)" />
                      <path d="M 114.3 66 A 132 132 0 0 1 0 132 L 0 0 Z" fill="var(--accent-deep)" />
                      <path d="M 0 132 A 132 132 0 0 1 -114.3 66 L 0 0 Z" fill="var(--surface)" stroke="var(--edge-soft)" strokeWidth="1.5" />
                      <path d="M -114.3 66 A 132 132 0 0 1 -114.3 -66 L 0 0 Z" fill="var(--danger)" />
                      <path d="M -114.3 -66 A 132 132 0 0 1 0 -132 L 0 0 Z" fill="var(--accent-bright)" />
                      <circle r="34" fill="var(--hub)" stroke="var(--background)" strokeWidth="3" />
                    </g>
                    <g className="fig-note" fontSize="15">
                      <text x="210" y="86" textAnchor="middle" fill="var(--accent-ink)">Each line → one segment</text>
                      <text x="210" y="332" textAnchor="middle" fill="var(--text)">Spin 2–5 s → winner fills the card</text>
                    </g>
                  </svg>
                  <figcaption>Entries become segments, the spin slows, the winner reads across the room.</figcaption>
                </figure>
              </section>
            );
          }
          if (section.items?.length && (section.id === "use-cases" || section.id === "features")) {
            const features = section.id === "features";
            return (
              <section className="section" id={section.id} key={section.id}>
                <h2>{section.title}</h2>
                <div className="section-body">
                  <RichText text={section.body} />
                </div>
                <div className={features ? "feature-list" : "card-grid"}>
                  {section.items.map((item) => (
                    <div className={features ? undefined : "card"} key={item.title}>
                      <h3>{item.title}</h3>
                      <RichText text={item.body} />
                    </div>
                  ))}
                </div>
                {!features ? (
                  <p className="band-more">
                    <a className="quiet-link" href="/wheels/">
                      {t.wheelsHubLink}
                    </a>
                  </p>
                ) : null}
                {features ? <FairnessBand t={t} /> : null}
                {!features ? <TeamBand t={t} /> : null}
              </section>
            );
          }
          return (
            <Fragment key={section.id}>
              <section className="section" id={section.id}>
                <div className="free-line">
                  <h2>{section.title}</h2>
                  <RichText text={section.body} />
                </div>
              </section>
            </Fragment>
          );
        })}

        <ContactBand t={t} />

        <div className="band closing-band">
          <p className="section-lede">
            Your entries are still in the wheel — <a href="#tool">spin the wheel</a> for the next pick.
          </p>
        </div>

        {faqSection && !content.sections.some((s) => s.id === "faq") ? (
          <section className="section" id="faq">
            <h2>{faqSection.title}</h2>
          </section>
        ) : null}
      </main>
      <SiteFooter config={siteConfig} t={t} />
    </PageDocument>
  );
}
