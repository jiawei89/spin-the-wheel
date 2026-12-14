import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { richCopy } from "@/components/site/RichCopy";
import { ContentSections } from "@/components/site/ContentSections";
import content from "@/content/pricing.json";
import { PLUS_INTRO_OFFER, PLUS_ANNUAL_OFFER } from "@/lib/plus-offer";
import { CheckoutReturn } from "@/components/native/CheckoutReturn";
import { RestorePurchase } from "@/components/native/RestorePurchase";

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
  const primaryCta = content.ctas.find((cta) => cta.primary) ?? content.ctas[0];

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="wrap">
        <CheckoutReturn />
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
                const offer = kind === "free" ? null : kind === "plus" ? PLUS_INTRO_OFFER : PLUS_ANNUAL_OFFER;
                return (
                  <li className={`plan-card${kind !== "free" ? " plan-card-paid" : ""}`} key={item.title}>
                    <strong>{richCopy(item.title)}</strong>
                    <p>{richCopy(item.body)}</p>
                    {kind !== "free" && offer ? (
                      <>
                        <a
                          className="btn btn-primary"
                          href={offer.href}
                          data-shipsite-checkout
                          data-product={offer.tierId}
                          data-shipsite-cta={offer.tierId}
                          data-shipsite-moment="page"
                          data-shipsite-offer={offer.id}
                          data-shipsite-variant="control"
                        >
                          {offer.button}
                        </a>
                        {offer.terms ? <p className="plan-terms">{offer.terms}</p> : null}
                      </>
                    ) : (
                      <a className="btn btn-secondary" href={primaryCta?.href ?? "/"}>{primaryCta?.label ?? "Start with the free wheel"}</a>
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
            <RestorePurchase />
          </section>
        )}

        <ContentSections sections={rest} headingIdPrefix="pricing" faq={content.faq} />
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
