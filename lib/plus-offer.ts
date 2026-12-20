// The Plus offers, one shared object per paid surface, with the approved
// pricing copy (content/pricing.json: $5/month, $48/year; the free wheel is
// unlimited on the visitor's own device). The wheel tool's result-moment card
// (WheelTool) and the recovery card sell from these objects, so every surface
// carries the same offer id the funnel reports (plus-monthly / plus-annual).
// The $2.99 first-month intro expired with its contract date of Dec 18, 2026
// and is gone from every live surface (exp-paywall-example repair): no
// countdown and no ends date is shown anywhere; the Worker's own checkout
// gating still refuses the expired intro product server-side.

import type { PaywallOffer } from "@/components/Paywall";

// Owner request orq_r1c8hintnw: a 14-day money-back guarantee, in the
// European market's style. One number, one line, shown wherever the offer's
// terms show (paywall card terms, pricing page, checkout entry).
export const MONEY_BACK_DAYS = 14;
export const MONEY_BACK_LINE =
  "14-day money-back guarantee — cancel anytime; full refund within 14 days of purchase, no questions asked.";

// exp_checkout_signin_explain_2026-12-13: the pricing page buy control's
// reassurance line — the same one the paywall cards show under their button.
export const SIGNIN_NOTE = MONEY_BACK_LINE;

// The monthly tier: the contract's real price, no intro words to promise.
export const plusMonthlyAfterIntro = (): PaywallOffer => ({
  id: "plus-monthly",
  tierId: "plus",
  button: "Get Plus — $5/month",
  terms: null,
  moneyBackDays: MONEY_BACK_DAYS,
  moneyBackLine: MONEY_BACK_LINE,
  href: "/api/pay/checkout?plan=plus",
});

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

/** The result-moment card's words: the contract's entitlements (plus one concrete free-gap example). */
export const PLUS_RESULT_CARD = {
  title: "Want the site's server to do the work?",
  bullets: [
    "Sync up to 20 wheels across your devices",
    "Collect up to 100 participant results a month",
    "50 AI entry ideas a month",
  ] as const,
  example:
    "Free: your wheel lives in this browser only — refresh or switch devices and it's gone. Plus: it syncs and your results are saved.",
  workaround: "The free wheel stays free and unlimited on your own device.",
};
