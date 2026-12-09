// The entry offer, one shared object for every paid Plus moment, with its
// words from the approved pricing copy (content/pricing.json: intro $2.99
// first month, new customers only, then $5/month, 50 cloud generations a
// month, offer ends Dec 18, 2026; the free wheel is unlimited on the
// visitor's own device). The wheel tool's result-moment card (WheelTool)
// and the pricing page buy controls sell from this one object, so every
// surface carries the same offer id the funnel reports (plus-intro).

import type { PaywallOffer } from "@/components/Paywall";

export const PLUS_INTRO_OFFER: PaywallOffer = {
  id: "plus-intro",
  tierId: "plus",
  button: "Get Plus — $2.99 first month",
  terms: "then $5/month",
  href: "/api/pay/checkout?plan=plus",
};

/** The result-moment card's words, all from the approved pricing copy. */
export const PLUS_RESULT_CARD = {
  title: "Want the site's server to do the work?",
  bullets: [
    "50 cloud generations a month",
    "New customers only: $2.99 for your first month, then $5/month",
    "Offer ends Dec 18, 2026",
  ] as const,
  workaround: "The free wheel stays free and unlimited on your own device.",
};
