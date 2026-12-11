"use client";

// Owner request orq_ripu7k21gj (conversion check, step 8 Recovery): a visitor
// who clicked buy and left without paying is recovered once, with consent.
// lib/funnel.ts remembers the click first-party in localStorage; when the
// visitor comes back, this card offers the plan they left. One attempt only:
// shown once, dismissed means never again, already paying means never. The
// countdown counts to the contract's own end date (lib/plus-offer.ts
// INTRO_ENDS_AT, "Offer ends Dec 18, 2026") — a fixed date, so it can only
// run out, never reset. No invented reviews, counts or deadlines: every
// number here is the pricing contract's own, and the free tier stays free.

import { useEffect, useState } from "react";
import { OfferCard } from "@/components/Paywall";
import type { PaywallOffer } from "@/components/Paywall";
import { PLUS_INTRO_OFFER, PLUS_ANNUAL_OFFER, PLUS_RESULT_CARD, plusMonthlyAfterIntro, INTRO_ENDS_AT } from "@/lib/plus-offer";

const ABANDONED_KEY = "stw:abandonedCheckout";
const HANDLED_KEY = "stw:recoveryHandled";

type Saved = { plan: string; at: string };

export default function RecoveryOffer() {
  const [saved, setSaved] = useState<Saved | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      let offer: Saved | null = null;
      try {
        if (!localStorage.getItem(HANDLED_KEY)) {
          const raw = localStorage.getItem(ABANDONED_KEY);
          if (raw) {
            const parsed: unknown = JSON.parse(raw);
            if (parsed && typeof parsed === "object" && typeof (parsed as Saved).plan === "string") offer = parsed as Saved;
          }
        }
      } catch {
        return;
      }
      if (!offer || (offer.plan !== "plus" && offer.plan !== "plus-annual")) return;
      // A visitor who already pays needs no recovery: mark it handled and stop.
      try {
        const me = await fetch("/api/auth/me", { headers: { accept: "application/json" } });
        if (me.ok) {
          const data: unknown = await me.json();
          const plan = (data as { user?: { plan?: string }; plan?: string })?.user?.plan ?? (data as { plan?: string })?.plan;
          if (plan && plan !== "free") {
            try { localStorage.setItem(HANDLED_KEY, "1"); } catch {}
            return;
          }
        }
      } catch {}
      if (alive) setSaved(offer);
    })();
    return () => { alive = false; };
  }, []);

  // Recovered once: this abandonment never shows the card again, click or not.
  useEffect(() => {
    if (!saved) return;
    try { localStorage.setItem(HANDLED_KEY, "1"); } catch {}
  }, [saved]);

  const dismiss = () => {
    // Consent: one polite attempt, an easy no, never asked again.
    try { localStorage.setItem(HANDLED_KEY, "1"); } catch {}
    setSaved(null);
  };

  if (!saved) return null;

  const annual = saved.plan === "plus-annual";
  const introLive = Date.now() < INTRO_ENDS_AT;
  const offer: PaywallOffer = annual ? PLUS_ANNUAL_OFFER : introLive ? PLUS_INTRO_OFFER : plusMonthlyAfterIntro();
  const days = Math.ceil((INTRO_ENDS_AT - Date.now()) / 86400000);
  const bullets = annual
    ? ["$48 a year — about $4 a month", "50 cloud generations a month", "14-day money-back guarantee"]
    : introLive
      ? [
          PLUS_RESULT_CARD.bullets[0],
          "New customers only: $2.99 for your first month, then $5/month",
          `Offer ends Dec 18, 2026 — ${days} ${days === 1 ? "day" : "days"} left`,
        ]
      : ["$5/month, cancel anytime", "50 cloud generations a month", "14-day money-back guarantee"];

  return (
    <div className="wrap recovery">
      <OfferCard
        moment="return"
        offer={offer}
        title={annual ? "Welcome back — your Plus yearly plan is still here" : "Welcome back — your Plus offer is still here"}
        bullets={bullets}
        workaround={PLUS_RESULT_CARD.workaround}
      />
      <button type="button" className="btn btn-secondary recovery-decline" onClick={dismiss}>
        No thanks
      </button>
    </div>
  );
}
