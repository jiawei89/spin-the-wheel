// The entry offer, one shared object for every paid Plus moment, with its
// words from the approved pricing copy (content/pricing.json: intro $2.99
// first month, new customers only, then $5/month, 50 cloud generations a
// month, offer ends Dec 18, 2026; the free wheel is unlimited on the
// visitor's own device). The wheel tool's result-moment card (WheelTool)
// and the pricing page buy controls sell from this one object, so every
// surface carries the same offer id the funnel reports (plus-intro).

import type { PaywallOffer } from "@/components/Paywall";

// Owner request orq_r1c8hintnw: a 14-day money-back guarantee, in the
// European market's style. One number, one line, shown wherever the offer's
// terms show (paywall card terms, pricing page, checkout entry).
// Experiment exp_checkout_signin_explain_2026-12-13 (checkout step, lever
// friction): a signed-out visitor who presses a buy control lands on Google
// sign-in with no explanation and abandons there. One short reassurance
// line under every buy control, the same words on every surface that shows
// the checkout entry (paywall cards, pricing page). No price claim in it.
export const SIGNIN_NOTE =
  "You'll sign in with Google first (it's part of buying), then go straight to checkout.";

export const MONEY_BACK_DAYS = 14;
export const MONEY_BACK_LINE =
  "14-day money-back guarantee — cancel anytime; full refund within 14 days of purchase, no questions asked.";

export const PLUS_INTRO_OFFER: PaywallOffer = {
  id: "plus-intro",
  tierId: "plus",
  button: "Get Plus — $2.99 first month",
  terms: "then $5/month",
  moneyBackDays: MONEY_BACK_DAYS,
  moneyBackLine: MONEY_BACK_LINE,
  href: "/api/pay/checkout?plan=plus",
};

// The contract's own end of the entry offer (content/pricing.json: "Offer
// ends Dec 18, 2026"; the Worker enforces the same date). A fixed date, so a
// countdown to it can only run out — it never resets.
export const INTRO_ENDS_AT = Date.parse("2026-12-18T23:59:59Z");

// The yearly tier's own offer: $48 a year, the contract's "about $4/month".
export const PLUS_ANNUAL_OFFER: PaywallOffer = {
  id: "plus-annual",
  tierId: "plus-annual",
  button: "Get Plus yearly — $48/year",
  terms: "billed once a year — about $4 a month",
  moneyBackDays: MONEY_BACK_DAYS,
  moneyBackLine: MONEY_BACK_LINE,
  href: "/api/pay/checkout?plan=plus-annual",
};

// The monthly tier once the intro offer has run out: the contract's real
// price, no intro words left to promise.
export const plusMonthlyAfterIntro = (): PaywallOffer => ({
  ...PLUS_INTRO_OFFER,
  id: "plus-monthly",
  button: "Get Plus — $5/month",
  terms: null,
});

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
