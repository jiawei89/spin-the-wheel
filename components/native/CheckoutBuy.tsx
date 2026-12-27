"use client";

import { useRef } from "react";
import type { PaywallOffer } from "@/components/Paywall";

/**
 * chg_ux_c9a8ba535b48640d (/pricing dead click): the plan card's buy link with
 * press feedback. aria-busy is written straight to the DOM on pointerdown and
 * again on the click (the keyboard path) so the pressed state paints before any
 * React render round trip. The click itself is never prevented and no
 * navigation is queued by this component, so the link stays a direct checkout
 * link (data-shipsite-checkout, href untouched) and the platform funnel keeps
 * driving it. The pressed state clears if the press is released off the link
 * or, on a timeout, if navigation never happens.
 */
export function CheckoutBuy({ offer }: { offer: PaywallOffer }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const pressed = useRef(false);
  const timer = useRef<number | null>(null);

  const busy = (on: boolean) => {
    const el = ref.current;
    if (!el) return;
    if (on) el.setAttribute("aria-busy", "true");
    else el.removeAttribute("aria-busy");
  };
  const stopTimer = () => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  };

  return (
    <a
      className="btn btn-primary"
      href={offer.href}
      data-shipsite-checkout
      data-product={offer.tierId}
      data-shipsite-cta={offer.tierId}
      data-shipsite-moment="page"
      data-shipsite-offer={offer.id}
      data-shipsite-variant="control"
      ref={ref}
      onPointerDown={() => {
        stopTimer();
        pressed.current = true;
        busy(true);
      }}
      onPointerUp={() => {
        pressed.current = false;
      }}
      onPointerLeave={() => {
        if (pressed.current) {
          pressed.current = false;
          busy(false);
        }
      }}
      onPointerCancel={() => {
        pressed.current = false;
        busy(false);
      }}
      onClick={() => {
        pressed.current = false;
        stopTimer();
        busy(true);
        // Navigation normally takes the page away before this fires; if the
        // checkout never starts (offline, keys unbound), drop the state again.
        timer.current = window.setTimeout(() => {
          timer.current = null;
          busy(false);
        }, 6000);
      }}
    >
      {offer.button}
    </a>
  );
}
