import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { richCopy } from "@/components/site/RichCopy";
import { ContentSections } from "@/components/site/ContentSections";
import content from "@/content/pricing.json";

function planIdFor(title: string): string {
  const t = title.toLowerCase();
  return /year|annual|yr/.test(t) ? "plus-annual" : "plus";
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
  const primaryPlan = planIdFor(primaryCta?.label ?? "");

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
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
                const plan = planIdFor(item.title);
                return (
                  <li className={`plan-card${plan === "plus" ? " plan-card-lead" : ""}`} key={item.title}>
                    <strong>{richCopy(item.title)}</strong>
                    <p>{richCopy(item.body)}</p>
                    <a
                      className="btn btn-primary"
                      href={`/api/pay/checkout?plan=${plan}`}
                      data-shipsite-checkout
                      data-product={plan}
                    >
                      {plan === primaryPlan && primaryCta ? primaryCta.label : "Get Plus"}
                    </a>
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
      </main>
      <SiteFooter config={config} />
    </>
  );
}
