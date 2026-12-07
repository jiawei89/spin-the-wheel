// The pricing page renders its approved copy verbatim: Free $0; optional Plus
// $5/month with the $2.99 first month for new customers (offer ends
// Dec 18, 2026); Plus yearly $48/year billed yearly (about $4/month). Plus
// sells the pricing contract's three cloud extras — sync for 20 wheels, 100
// collected results a month, 50 AI entry ideas a month — and the device tools
// stay free with no sign-in. content/pricing.json carries the same document.
import { findRoute, siteConfig } from "@/lib/site-config";
import type { PageContent } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import PageDocument from "@/components/site/PageDocument";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { RichText } from "@/components/site/RichText";
import { FaqList } from "@/components/site/Sections";
import PlanCards from "@/components/native/PlanCards";

const PRICING_CONTENT: PageContent = {
  title: "Pricing – Spin the Wheel pricing",
  description:
    "Spin the Wheel is free to use on your device: paste entries, spin the wheel, split teams, share results. Optional Plus ($5/month or $48/year) adds cloud sync for 20 wheels, result collection (100 a month) and AI entry ideas (50 a month).",
  h1: "Spin the Wheel pricing",
  heroText:
    "The whole tool set is free: paste your entries and [spin the wheel](/), split a list with the [random team generator](/random-team-generator/) and audit the results — all in your browser, no account needed. Plus is optional: cloud sync for 20 wheels, 100 collected results a month and 50 AI entry ideas a month. Pick monthly or yearly below.",
  ctas: [
    {
      label: "Start with Plus",
      href: "/pricing/",
      primary: true,
      action: "checkout",
      product: "plus",
    },
  ],
  sections: [
    {
      id: "plans",
      title: "Plans",
      body: "Two ways to use Spin the Wheel: the whole tool set free on your device, or optional Plus for the cloud extras, priced in the cards and table below.",
      items: [
        {
          title: "Free",
          body:
            "$0. The wheel, the presets, the random team generator and the fairness audit run on your device, with no sign-in, no count and no ads.",
        },
        {
          title: "Plus",
          body:
            "The new-customer price above runs for the first month (offer ends Dec 18, 2026). The comparison table below lists exactly what that buys, and the device tools keep running the same either way.",
        },
        {
          title: "Plus yearly",
          body:
            "One payment covers twelve months of the same Plus — about a fifth less than paying monthly.",
        },
      ],
    },
    {
      id: "comparison",
      title: "What separates the plans",
      body: "Everything else is the same on every plan: spin as many times as you like, elimination and weighted modes, presets, the team generator, the 10,000-spin audit, themes and sounds.",
      table: {
        caption: "Free vs Plus",
        columns: ["Free", "Plus"],
        rows: [
          { cells: ["Price", "$0", "Monthly or yearly — see the prices on the plan cards above; new customers pay less for the first month"] },
          { cells: ["Cloud wheel sync", "Wheels stay on this device", "20 wheels, synced across devices"] },
          { cells: ["Collected results a month", "Not included", "100 participant results a month"] },
          { cells: ["AI entry ideas a month", "Not included", "50 a month, marked as AI-generated"] },
          { cells: ["Sign-in", "Not needed", "Needed for the Plus extras"] },
          { cells: ["Device use of the wheel", "Full, no count", "Full, no count"] },
        ],
      },
    },
    {
      id: "faq",
      title: "Billing questions",
      body: "The short answers on paying, cancelling and what Plus includes.",
    },
  ],
  faq: [
    {
      question: "Is Spin the Wheel really free?",
      answer:
        "Yes, and not as a trial: the free core never becomes paid-only. The one paid thing on the site is the optional Plus tier, and its prices are on this page.",
    },
    {
      question: "Do I need an account?",
      answer:
        "Not for the tools: share links carry your entries in the URL itself and exports download straight from the browser. An account is only needed for the Plus extras, which the comparison table above prices and limits.",
    },
    {
      question: "When does the discounted first month end, and what renews after it?",
      answer:
        "Your first month runs at the new-customer price shown on the Plus card above. When that month is over, the plan renews at Plus's regular monthly rate unless you cancel before the renewal date. The offer ends Dec 18, 2026, so a subscription started after that date pays the regular rate from the first month.",
    },
    {
      question: "Can I cancel?",
      answer:
        "Yes, at any time: the Manage subscription control on this page opens the billing portal, and cancelling there stops the next charge. Your plan keeps running until the end of the period you already paid for. After that, the site returns you to the free device tools, which need no account.",
    },
    {
      question: "What does Plus include?",
      answer:
        "Exactly what the comparison table on this page lists under Plus: the three cloud extras, each with its monthly limit. The tools themselves keep running on your device and never count against those limits.",
    },
    {
      question: "I was charged wrongly or a paid feature failed. What do I do?",
      answer:
        "Write through the form on the [contact page](/contact/) with the email your checkout used, the date of the charge and what happened. The owner reads every message and answers billing problems there.",
    },
    {
      question: "Do you offer refunds?",
      answer:
        "There is no automatic refund policy. If a charge is wrong, or the paid extras never worked for you, describe it in the contact form and the owner will put it right — by refund, credit or fix, case by case.",
    },
  ],
  schema: {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        name: "Spin the Wheel Plus",
        description: "Cloud sync for 20 wheels, 100 collected results a month and 50 AI entry ideas a month for the Spin the Wheel tool set.",
        offers: [
          { "@type": "Offer", name: "Plus monthly", price: "5.00", priceCurrency: "USD", category: "subscription" },
          { "@type": "Offer", name: "Plus yearly", price: "48.00", priceCurrency: "USD", category: "subscription" },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "Is Spin the Wheel really free?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes, and not as a trial: the free core never becomes paid-only. The one paid thing on the site is the optional Plus tier, and its prices are on this page.",
            },
          },
          {
            "@type": "Question",
            name: "Do I need an account?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Not for the tools: share links carry your entries in the URL itself and exports download straight from the browser. An account is only needed for the Plus extras, which the comparison table above prices and limits.",
            },
          },
          {
            "@type": "Question",
            name: "When does the discounted first month end, and what renews after it?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Your first month runs at the new-customer price shown on the Plus card above. When that month is over, the plan renews at Plus's regular monthly rate unless you cancel before the renewal date. The offer ends Dec 18, 2026, so a subscription started after that date pays the regular rate from the first month.",
            },
          },
          {
            "@type": "Question",
            name: "Can I cancel?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes, at any time: the Manage subscription control on the pricing page opens the billing portal, and cancelling there stops the next charge. Your plan keeps running until the end of the period you already paid for.",
            },
          },
          {
            "@type": "Question",
            name: "What does Plus include?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Exactly what the comparison table on this page lists under Plus: the three cloud extras, each with its monthly limit. The tools themselves keep running on your device and never count against those limits.",
            },
          },
          {
            "@type": "Question",
            name: "I was charged wrongly or a paid feature failed. What do I do?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Write through the contact form with the email your checkout used, the date of the charge and what happened.",
            },
          },
          {
            "@type": "Question",
            name: "Do you offer refunds?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "There is no automatic refund policy. Wrong charges and failed extras are put right case by case through the contact form.",
            },
          },
        ],
      },
      {
        "@type": "WebPage",
        name: "Spin the Wheel pricing",
        dateModified: "2026-12-06",
      },
    ],
  },
};

export default function PricingPage() {
  const route = findRoute("/pricing/") ?? siteConfig.routes[0];
  const content = PRICING_CONTENT;
  const t = uiStringsFor(siteConfig.language || "en");
  const plans = content.sections.find((s) => s.id === "plans");
  const compare = content.sections.find((s) => s.id === "comparison");
  const faqSection = content.sections.find((s) => s.id === "faq");
  const cta = content.ctas.find((c) => c.primary) ?? content.ctas[0];
  const table = compare?.table;
  const columns = table?.columns ?? [];
  const checkoutPlan = cta?.product ?? "plus";
  // The runtime contract requires sign-in (requiresAuth) and this site runs
  // its own Worker backend (backendMode "WORKER_REQUIRED"), so the platform's
  // Google sign-in control renders here and in the header account area. Auth
  // endpoints answer errors with friendly HTML, never raw JSON.
  const authReady =
    siteConfig.runtimeCapabilityTruth?.backendMode === "WORKER_REQUIRED" ||
    siteConfig.runtimeCapabilityTruth?.authE2E === true;

  return (
    <PageDocument route={route} content={content}>
      <SiteHeader config={siteConfig} t={t} />
      <main id="main" className="page-main">
        <div className="headline pricing-head">
          <h1>{content.h1}</h1>
          <div className="lede">
            <RichText text={content.heroText} />
          </div>
          <p className="cta-row pricing-cta">
            {cta ? (
              cta.action === "checkout" ? (
                <a
                  className="btn-primary"
                  href={`/api/pay/checkout?plan=${checkoutPlan}`}
                  data-shipsite-checkout="true"
                  data-shipsite-cta="checkout"
                  data-shipsite-moment="page"
                  data-shipsite-offer={checkoutPlan}
                  data-shipsite-variant="pricing_page"
                  data-product={checkoutPlan}
                >
                  {cta.label}
                </a>
              ) : (
                <a className="btn-primary" href={cta.href ?? "/"}>
                  {cta.label}
                </a>
              )
            ) : null}
            {authReady ? (
              <a className="signin-link" href="/api/auth/google/start" data-shipsite-google-login="true">
                {t.signIn}
              </a>
            ) : null}
            <a className="quiet-link" href="/api/pay/portal" data-shipsite-billing-portal="true">
              {t.manageBilling}
            </a>
            <a className="quiet-link" href="/">
              Spin the wheel free
            </a>
          </p>
        </div>

        <section className="section" id="plans">
          <h2>{plans?.title}</h2>
          {plans?.body ? (
            <div className="section-body">
              <RichText text={plans.body} />
            </div>
          ) : null}
          {plans ? <PlanCards t={t} items={plans.items ?? []} /> : null}
        </section>

        <section className="section" id="comparison">
          <h2>{compare?.title}</h2>
          {compare?.body ? (
            <div className="section-body">
              <RichText text={compare.body} />
            </div>
          ) : null}
          {table ? (
            <table className="preset-table compare-table">
              <caption>{table.caption}</caption>
              <thead>
                <tr>
                  <th scope="col" />
                  {columns.map((c) => (
                    <th scope="col" key={c}>
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(table.rows ?? []).map((r, ri) => {
                  const cells = r.cells;
                  return (
                    <tr key={cells[0] ?? ri}>
                      <th scope="row">{cells[0]}</th>
                      {cells.slice(1).map((cell, i) => (
                        <td key={i} data-label={columns[i] ?? ""}>
                          {cell}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : null}
        </section>

        <section className="section" id="faq">
          <h2>{faqSection?.title}</h2>
          {faqSection?.body ? (
            <div className="section-body">
              <RichText text={faqSection.body} />
            </div>
          ) : null}
          <FaqList faq={content.faq ?? []} />
        </section>
      </main>
      <SiteFooter config={siteConfig} t={t} />
    </PageDocument>
  );
}
