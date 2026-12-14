"use client";

import { useState } from "react";
import { refreshAccount } from "@/components/AccountArea";

type RestoreState = "idle" | "working" | "restored" | "none";

/**
 * Guest purchases and the sign-in bridge: a visitor may buy Plus without an
 * account; the order records the paid email. Once they sign in with Google
 * (any device), this control asks the Worker to match that verified email
 * against the paid orders server-side and link the entitlement back —
 * nothing is ever granted from a return URL.
 */
export function RestorePurchase() {
  const [state, setState] = useState<RestoreState>("idle");

  const restore = () => {
    setState("working");
    fetch("/api/pay/restore", { method: "POST", credentials: "same-origin" })
      .then(async (res) => {
        if (res.status === 401) {
          // Not signed in yet: Google sign-in returns to this page, where
          // the same control then matches the paid email server-side.
          window.location.href = `/api/auth/google/start?returnTo=${encodeURIComponent(
            window.location.pathname
          )}`;
          return;
        }
        const data = (await res.json()) as { restored?: string | null };
        setState(data.restored ? "restored" : "none");
        if (data.restored) void refreshAccount();
      })
      .catch(() => setState("idle"));
  };

  if (state === "restored") {
    return (
      <p className="plan-restore" role="status" data-shipsite-restore-purchase="restored">
        <strong>Restored.</strong> Your Plus entitlement is active on this Google account —
        it follows you to any device you sign in on.
      </p>
    );
  }
  return (
    <p className="plan-restore" data-shipsite-restore-purchase={state === "working" ? "working" : "true"}>
      Bought Plus as a guest?{" "}
      <button type="button" onClick={restore} disabled={state === "working"}>
        {state === "working" ? "Looking for your purchase…" : "Restore it after signing in"}
      </button>
      {state === "none" ? (
        <span> No active purchase matches the email on this Google account.</span>
      ) : null}
    </p>
  );
}
