"use client";

import { useState } from "react";
import { SIGNIN_NOTE } from "@/lib/plus-offer";
import type { PaywallOffer } from "@/components/Paywall";

/**
 * exp_checkout_signin_explain_2026-12-13 (checkout step, lever friction): the
 * pricing page's buy button, with the same reassurance line the paywall cards
 * show and aria-busy from the press while navigation to sign-in/checkout
 * starts. The funnel marks (data-shipsite-*) are exactly the ones the page had.
 */
export function CheckoutBuy({ offer }: { offer: PaywallOffer }) {
  const [busy, setBusy] = useState(false);
  return (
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
        aria-busy={busy || undefined}
        onClick={() => setBusy(true)}
      >
        {offer.button}
      </a>
      <p className="plan-terms">{SIGNIN_NOTE}</p>
      {offer.terms ? <p className="plan-terms">{offer.terms}</p> : null}
    </>
  );
}
