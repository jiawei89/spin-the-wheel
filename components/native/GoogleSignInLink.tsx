"use client";
// The Sign in control appears only once the backend reports Google auth as
// configured: a control a visitor cannot complete must not be offered (and
// the start route answers a stray navigation with a plain notice page).
import { useEffect, useState } from "react";

export default function GoogleSignInLink({ label }: { label: string }) {
  const [configured, setConfigured] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch("/api/auth/google/status", { headers: { accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { configured?: boolean } | null) => {
        if (alive && d && d.configured === true) setConfigured(true);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  if (!configured) return null;
  return (
    <a className="signin-link" href="/api/auth/google/start" data-shipsite-google-login="true">
      {label}
    </a>
  );
}
