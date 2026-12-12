"use client";

import { useEffect, useState } from "react";
import { refreshAccount } from "@/components/AccountArea";

type ReturnState = "idle" | "working" | "paid" | "pending";

// The buyer lands here straight from the payment provider: /api/pay/return
// redirects at once, so the page paints before anything is settled
// (orq_rjjt0mz1cz, chg_ux_740a3d297db089df). This strip then settles the
// checkout client-side after render and says so once it knows — nothing
// blocks the first paint.
export function CheckoutReturn() {
  const [state, setState] = useState<ReturnState>("idle");

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("checkout");
    if (!id) return;
    let live = true;
    let tries = 0;
    setState("working");
    const settle = () => {
      tries += 1;
      fetch(`/api/pay/plan?session_id=${encodeURIComponent(id)}`, { credentials: "same-origin" })
        .then((r) => r.json())
        .then((j: { paid?: boolean }) => {
          if (!live) return;
          if (j.paid) {
            setState("paid");
            // The header's signed-in strip reads the plan from /api/auth/me:
            // refresh it so it says Plus the moment the checkout settles.
            void refreshAccount();
          } else if (tries < 3) {
            window.setTimeout(settle, 2000);
          } else {
            setState("pending");
          }
        })
        .catch(() => {
          if (live && tries < 3) window.setTimeout(settle, 2000);
          else if (live) setState("pending");
        });
    };
    settle();
    return () => {
      live = false;
    };
  }, []);

  if (state === "idle") return null;
  return (
    <div className="checkout-return" role="status" data-checkout-return={state}>
      {state === "working" ? (
        <p>Finishing your payment…</p>
      ) : state === "paid" ? (
        <p>
          <strong>Payment confirmed — Plus is now active on your account.</strong> Your 20
          synced wheels, 100 collected results a month and 50 AI entry ideas a month are
          ready.
        </p>
      ) : (
        <p>
          Your payment is still processing. Plus switches on as soon as it clears — usually a
          few seconds — and nothing more is needed from you.
        </p>
      )}
    </div>
  );
}
