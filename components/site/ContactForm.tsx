"use client";

import { useState } from "react";

/**
 * The contact form every site carries: posts to the site's own Worker
 * (/api/contact), which stores the message in D1 and reports back here.
 */
export function ContactForm({ submitLabel }: { submitLabel: string }) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setStatus("…");
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: new FormData(form).get("email"),
          message: new FormData(form).get("message"),
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { stored?: boolean };
      setStatus(
        response.ok && data.stored
          ? "Message received — we'll reply to your email."
          : "Something went wrong storing the message. Please try again."
      );
      if (response.ok && data.stored) form.reset();
    } catch {
      setStatus("Network error — please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="contact-form" data-shipsite-contact onSubmit={onSubmit}>
      <label htmlFor="contact-email">Your email (so we can reply)</label>
      <input
        id="contact-email"
        type="email"
        name="email"
        required
        autoComplete="email"
        placeholder="you@example.com"
      />
      <label htmlFor="contact-message">Message</label>
      <textarea
        id="contact-message"
        name="message"
        rows={6}
        required
        placeholder="What can we help with?"
      />
      <button className="btn btn-primary" type="submit" disabled={busy} aria-busy={busy}>
        {submitLabel}
      </button>
      <p data-shipsite-status role="status" aria-live="polite">
        {status}
      </p>
    </form>
  );
}
