import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { richCopy } from "@/components/site/RichCopy";
import { ContentSections } from "@/components/site/ContentSections";
import content from "@/content/pricing.json";

type PlanKind = "free" | "plus" | "plus-annual";

function planKindFor(title: string): PlanKind {
  const t = title.toLowerCase();
  return /year|annual|yr/.test(t) ? "plus-annual" : /free/.test(t) ? "free" : "plus";
}

/**
 * /pricing/ — Plus against the free tool, side by side, each tier with its
 * own checkout link straight to the provider.
 */
export function PricingPage() {
  const config = siteConfig;
  const plans = content.sections.find((section) => section.id === "plans");
  const planItems = (plans as { items?: { title: string; body: string }[] } | undefined)?.items ?? [];
  const rest = content.sections.filter((section) => section.id !== "plans");
  const schema = content.schema as
    | { "@graph"?: { "@type"?: string; mainEntity?: { name: string; acceptedAnswer: { text: string } }[] }[] }
    | undefined;
  const faq =
    (schema?.["@graph"] ?? [])
      .find((node) => node["@type"] === "FAQPage")
      ?.mainEntity?.map((q) => ({ question: q.name, answer: q.acceptedAnswer.text })) ?? [];
  const primaryCta = content.ctas.find((cta) => cta.primary) ?? content.ctas[0];

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="wrap">
        <header className="hero">
          <h1>{content.h1}</h1>
          <p className="lead">{richCopy(content.heroText)}</p>
        </header>

        {plans && (
          <section className="notes" id={plans.id} aria-labelledby="pricing-plans">
            <h2 id="pricing-plans">{richCopy(plans.title)}</h2>
            {plans.body && <p className="notes-lede">{richCopy(plans.body)}</p>}
            <ul className="plans">
              {planItems.map((item) => {
                const kind = planKindFor(item.title);
                return (
                  <li className={`plan-card${kind !== "free" ? " plan-card-paid" : ""}`} key={item.title}>
                    <strong>{richCopy(item.title)}</strong>
                    <p>{richCopy(item.body)}</p>
                    {kind === "free" ? (
                      <a className="btn btn-secondary" href={primaryCta?.href ?? "/"}>{primaryCta?.label ?? "Start with the free wheel"}</a>
                    ) : (
                      <a
                        className="btn btn-primary"
                        href={`/api/pay/checkout?plan=${kind}`}
                        data-shipsite-checkout
                        data-product={kind}
                        data-shipsite-cta={kind}
                        data-shipsite-moment="page"
                        data-shipsite-offer={kind}
                        data-shipsite-variant="control"
                      >
                        {kind === "plus" && primaryCta ? "Get Plus" : "Get Plus yearly"}
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
            <p className="plan-manage">
              Already have Plus?{" "}
              <a href="/api/pay/portal" data-shipsite-billing-portal>
                Manage or cancel your subscription
              </a>
            </p>
          </section>
        )}

        <ContentSections sections={rest} headingIdPrefix="pricing" />

        {faq.length > 0 && (
          <section className="notes" aria-labelledby="pricing-faq">
            <h2 id="pricing-faq">Billing questions</h2>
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
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
