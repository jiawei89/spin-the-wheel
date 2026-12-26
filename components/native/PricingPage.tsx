import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { siteConfig, findRoute } from "@/lib/site-config";
import { richCopy } from "@/components/site/RichCopy";
import { ContentSections } from "@/components/site/ContentSections";
import content from "@/content/pricing.json";
import { plusMonthlyAfterIntro, PLUS_ANNUAL_OFFER } from "@/lib/plus-offer";
import { CheckoutReturn } from "@/components/native/CheckoutReturn";

type PlanKind = "free" | "plus" | "plus-annual";

function planKindFor(title: string): PlanKind {
  const t = title.toLowerCase();
  return /year|annual|yr/.test(t) ? "plus-annual" : /free/.test(t) ? "free" : "plus";
}

const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

/**
 * /pricing/ — Plus against the free tool, side by side, each tier with its
 * own checkout link straight to the provider.
 */
export function PricingPage() {
  const config = siteConfig;
  const lastModified = findRoute("/pricing/")?.lastModified;
  const updated = lastModified
    ? { iso: lastModified, label: UPDATED_FORMAT.format(new Date(lastModified)) }
    : null;
  const plans = content.sections.find((section) => section.id === "plans");
  const planItems =
    (plans as { items?: { title: string; body: string; plusNote?: string }[] } | undefined)?.items ?? [];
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
          <p className="pricing-tldr">
            In short: every wheel and picker here stays free forever, on your own device. The only
            paid thing is Plus — 50 server-run generations a month at $5/month (or $48/year, about
            $4 a month), with a 14-day money-back guarantee.
          </p>
          {updated && (
            <p className="page-updated">
              Last updated:{" "}
              <time dateTime={updated.iso}>{updated.label}</time>
            </p>
          )}
        </header>

        {plans && (
          <section className="notes" id={plans.id} aria-labelledby="pricing-plans">
            <h2 id="pricing-plans">{richCopy(plans.title)}</h2>
            {plans.body && <p className="notes-lede">{richCopy(plans.body)}</p>}
            <ul className="plans">
              {planItems.map((item) => {
                const kind = planKindFor(item.title);
                const offer = kind === "free" ? null : kind === "plus" ? plusMonthlyAfterIntro() : PLUS_ANNUAL_OFFER;
                // The contract's exact price per plan, with its billing
                // period: Free $0; Plus $5/month; Plus $48/year (billed
                // yearly), the yearly price beside the monthly one.
                const price =
                  kind === "free"
                    ? { amount: "$0", period: null as string | null }
                    : kind === "plus"
                      ? { amount: "$5", period: "/month" }
                      : { amount: "$48", period: "/year" };
                return (
                  <li className={`plan-card${kind !== "free" ? " plan-card-paid" : ""}`} key={item.title}>
                    <strong>{richCopy(item.title)}</strong>
                    <p className="plan-price">
                      <span className="plan-amount">{price.amount}</span>
                      {price.period ? <span className="plan-period">{price.period}</span> : null}
                    </p>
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
                      <>
                        <a className="btn btn-secondary" href={primaryCta?.href ?? "/"}>{primaryCta?.label ?? "Start with the free wheel"}</a>
                        {item.plusNote ? <p className="plan-terms">{item.plusNote}</p> : null}
                      </>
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

        <ContentSections sections={rest} headingIdPrefix="pricing" faq={content.faq} />
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
