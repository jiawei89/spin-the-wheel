"use client";

// The header's account area: a quiet sign-in link on the header's right end
// when the visitor is signed out, the account email and a sign-out control
// when they are signed in. Talks to the site's own auth routes
// (/api/auth/me, /api/auth/google/start, /api/auth/logout); no third-party
// widget is embedded here.

import { useEffect, useState } from "react";

type Account = { email: string; name?: string };

export default function AccountArea({
  signInLabel,
  signOutLabel,
}: {
  signInLabel: string;
  signOutLabel: string;
}) {
  const [account, setAccount] = useState<Account | null>(null);
  const [returnPath, setReturnPath] = useState("/");

  useEffect(() => {
    setReturnPath(
      window.location.pathname + window.location.search || "/"
    );
    let alive = true;
    fetch("/api/auth/me", { headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : { account: null }))
      .then((data: { account?: Account | null }) => {
        if (!alive) return;
        setAccount(data.account ?? null);
      })
      .catch(() => {
        /* stay on the signed-out view */
      });
    return () => {
      alive = false;
    };
  }, []);

  const signOut = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      /* the cookie clear is best-effort; drop the local state either way */
    }
    setAccount(null);
    window.location.reload();
  };

  // While /api/auth/me is still resolving the visitor sees the signed-out
  // link: the SSR HTML carries it (the platform reads it there), and a
  // signed-in visitor's area swaps in the moment the fetch answers.
  if (account) {
    return (
      <span className="account-area">
        <span className="account-email">{account.email}</span>
        <button className="account-signout" type="button" onClick={signOut}>
          {signOutLabel}
        </button>
      </span>
    );
  }

  return (
    <span className="account-area">
      <a
        className="signin-link"
        href={`/api/auth/google/start?return=${encodeURIComponent(returnPath)}`}
        data-shipsite-google-login="true"
      >
        {signInLabel}
      </a>
    </span>
  );
}
