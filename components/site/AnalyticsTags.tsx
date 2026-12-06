"use client";

// The owner's analytics tags, from lib/site-config.json's analyticsTags, on
// the production build only — never on a preview (on a preview build this
// component is a no-op). Renders nothing: a useEffect reads the config and
// appends each vendor's tag to document.head, with every id taken from the
// config so a later id change needs no code change. The only URLs written
// here are the vendors' own bootstrap addresses; Plausible's script address
// is read from the config, never written.
import { useEffect } from "react";
import rawConfig from "@/lib/site-config.json";
import { installFunnel } from "@/lib/funnel";

type AnalyticsTags = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string };
};

type ClarityStub = ((...args: unknown[]) => void) & { q?: unknown[] };

const analyticsTags = (rawConfig as { analyticsTags?: AnalyticsTags }).analyticsTags;

export default function AnalyticsTags() {
  // The site's own measurement (the selling funnel delegate) runs on every
  // build: it reports to the site's own event route, not to a vendor.
  useEffect(() => {
    installFunnel();
  }, []);

  useEffect(() => {
    // Preview and dev builds never measure.
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const w = window as Window & {
      dataLayer?: unknown[];
      gtag?: (...args: unknown[]) => void;
      clarity?: ClarityStub;
    };
    const holder = w as unknown as Record<string, boolean | undefined>;
    const marker = "__shipsiteAnalyticsTagsInstalled";
    if (holder[marker]) return;
    holder[marker] = true;

    const append = (attributes: Record<string, string>) => {
      const script = document.createElement("script");
      for (const [name, value] of Object.entries(attributes)) {
        script.setAttribute(name, value);
      }
      document.head.appendChild(script);
    };

    const ga4 = analyticsTags?.ga4;
    if (ga4) {
      // Google Analytics 4: the gtag bootstrap as ordinary code, then the
      // loader script.
      w.dataLayer = w.dataLayer || [];
      w.gtag = function () {
        (w.dataLayer as unknown[]).push(arguments);
      };
      w.gtag("js", new Date());
      w.gtag("config", ga4);
      append({ src: `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`, async: "" });
    }

    const clarity = analyticsTags?.clarity;
    if (clarity) {
      // Microsoft Clarity: the event-queue stub, then the tag script.
      const clarityStub = function () {
        (w.clarity!.q = w.clarity!.q || []).push(arguments);
      } as ClarityStub;
      w.clarity = w.clarity || clarityStub;
      append({ src: `https://www.clarity.ms/tag/${encodeURIComponent(clarity)}`, async: "" });
    }

    const gtm = analyticsTags?.gtm;
    if (gtm) {
      // Google Tag Manager: the gtm.start event, then the container loader.
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      append({ src: `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtm)}`, async: "" });
    }

    const cloudflareToken = analyticsTags?.cloudflare;
    if (cloudflareToken) {
      // Cloudflare Web Analytics: the beacon with its token attribute.
      append({
        src: "https://static.cloudflareinsights.com/beacon.min.js",
        defer: "",
        "data-cf-beacon": JSON.stringify({ token: cloudflareToken }),
      });
    }

    const plausible = analyticsTags?.plausible;
    if (plausible?.src) {
      // Plausible: the script address and its site domain come from the config.
      const attributes: Record<string, string> = { src: plausible.src, defer: "" };
      if (plausible.domain) attributes["data-domain"] = plausible.domain;
      append(attributes);
    }
  }, []);

  return null;
}
