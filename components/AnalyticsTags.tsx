"use client";

// The owner's analytics tags, installed from lib/site-config.json's
// analyticsTags — never hard-coded ids, so a later id change is a config
// edit, not a code change. Renders nothing: the tags are appended to
// document.head in an effect, and only on the production build
// (NEXT_PUBLIC_BUILD_ENV=production). The preview (and dev) stay clean, so
// test traffic never reaches the owner's analytics.
//
// Every address this file names belongs to one of the five vendors the
// owner's analyticsTags can hold — no other external URL appears here.
import { useEffect } from "react";
import { isPreviewDeployment, siteConfig } from "../lib/site-config";

export default function AnalyticsTags() {
  useEffect(() => {
    if (isPreviewDeployment()) return;
    const tags = siteConfig.analyticsTags;
    if (!tags) return;

    // One helper: create the vendor's script tag and hang it in <head>.
    const load = (src: string, attrs?: Record<string, string>) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      if (attrs) {
        for (const [name, value] of Object.entries(attrs)) {
          script.setAttribute(name, value);
        }
      }
      document.head.appendChild(script);
    };

    // Google Analytics 4: gtag.js, seeded from analyticsTags.ga4.
    if (tags.ga4) {
      const w = window as unknown as {
        dataLayer?: unknown[];
        gtag?: (...args: unknown[]) => void;
      };
      w.dataLayer = w.dataLayer || [];
      w.gtag = function () {
        (w.dataLayer as unknown[]).push(arguments);
      };
      w.gtag("js", new Date());
      w.gtag("config", tags.ga4);
      load(`https://www.googletagmanager.com/gtag/js?id=${tags.ga4}`);
    }

    // Microsoft Clarity: session replay, seeded from analyticsTags.clarity.
    if (tags.clarity) {
      const w = window as unknown as {
        clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
      };
      w.clarity =
        w.clarity ||
        function () {
          (w.clarity!.q = w.clarity!.q || []).push(arguments);
        };
      load(`https://www.clarity.ms/tag/${tags.clarity}`);
    }

    // Google Tag Manager: dataLayer + gtm.js, seeded from analyticsTags.gtm.
    if (tags.gtm) {
      const w = window as unknown as { dataLayer?: unknown[] };
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      load(`https://www.googletagmanager.com/gtm.js?id=${tags.gtm}`);
    }

    // Cloudflare Web Analytics: the beacon, seeded from analyticsTags.cloudflare.
    if (tags.cloudflare) {
      load("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    // Plausible: the script address and site domain come from the config.
    if (tags.plausible?.src) {
      load(tags.plausible.src, {
        "data-domain": tags.plausible.domain || "",
      });
    }
  }, []);

  return null;
}
