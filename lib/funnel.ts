"use client";
// The selling-funnel delegate (selling-funnel.v1) and the funnel event names
// the site reports: price_view, first_paid_use, task_start/complete/error,
// paywall_shown and cta_click. owner-accounts.md "The selling funnel" is the
// contract; installShipsiteFunnel(track) below is copied from it.
// Reporting itself goes through lib/analytics.ts, the site's one reporter:
// window.__shipsiteEvents, the analytics platforms the layout loaded
// (production only, from lib/site-config.json's analyticsTags) and the site's
// own /api/_site/events route.

import { siteConfig } from "@/lib/site-config";
import { track as reportEvent } from "@/lib/analytics";

declare global {
  interface Window {
    __shipsiteFunnel?: unknown;
    dataLayer?: unknown[];
  }
}

export type FunnelProps = Record<string, string | number | boolean>;

function analyticsId(key: string): string {
  try {
    const tags = siteConfig.analyticsTags;
    const value = tags?.[key as keyof NonNullable<typeof tags>];
    return typeof value === "string" ? value : "";
  } catch {
    return "";
  }
}

export function track(name: string, props: FunnelProps = {}) {
  if (typeof window === "undefined") return;
  try {
    if (analyticsId("clarity") && typeof window.clarity === "function") {
      window.clarity("event", name);
      window.clarity("set", "funnel_step", name);
    }
  } catch {
    /* analytics must never break the tool */
  }
  reportEvent(name, props);
}

// Visits that start the tool count once per page load.
const started = new Set<string>();
export function taskStart(tool: string) {
  const key = `start:${tool}`;
  if (started.has(key)) return;
  started.add(key);
  track("task_start", { tool });
}
export function taskComplete(tool: string) {
  track("task_complete", { tool });
}
export function taskError(tool: string, reason: string) {
  track("task_error", { tool, reason });
}
// tool_job: one report per finished job (the spin that produced a winner),
// naming the visitor's first action afterwards: retry (ran the same input
// again), adjust (changed the input or a setting), download (saved, exported
// or collected the result), play (used or shared the result) or leave (the
// page was hidden with a result showing).
export function toolJob(props: FunnelProps) {
  track("tool_job", props);
}
export function priceView(planId: string) {
  track("price_view", { plan_id: planId });
}
export function firstPaidUse(planId: string) {
  const key = `first_paid_use:${planId}`;
  if (started.has(key)) return;
  started.add(key);
  track("first_paid_use", { plan_id: planId });
}

// Copied exactly from .shipsite/plan/owner-accounts.md ("The selling funnel").
// Its moment list and its checks are the ones QA judges with.
function installShipsiteFunnel(trackFn: (name: string, props: FunnelProps) => void) {
  if (typeof window === "undefined" || typeof document === "undefined") return null;
  if (window.__shipsiteFunnel) return window.__shipsiteFunnel;
  var MOMENTS = ["wait", "limit", "result", "export", "return", "page"];
  var TAG = /^[a-z0-9][a-z0-9_.-]{0,39}$/i;
  var VARIANT = /^(?:[a-z0-9][a-z0-9_.-]{0,39}|[a-z][a-z0-9_]{2,15}:[a-z][a-z0-9_]{0,7}(?:,[a-z][a-z0-9_]{2,15}:[a-z][a-z0-9_]{0,7})*)$/;
  var ref = Array.from(crypto.getRandomValues(new Uint8Array(8)), function (b) {
    return b.toString(16).padStart(2, "0");
  }).join("");
  var state = {
    version: "selling-funnel.v1",
    ref: ref,
    events: [] as { name: string; props: FunnelProps; at: string }[],
  };
  window.__shipsiteFunnel = state;
  function own(el: Element) {
    var out: FunnelProps = {};
    var moment = el.getAttribute("data-shipsite-moment");
    if (moment && MOMENTS.indexOf(moment) >= 0) out.moment = moment;
    var offer = el.getAttribute("data-shipsite-offer");
    if (offer && TAG.test(offer)) out.offer_id = offer;
    var variant = el.getAttribute("data-shipsite-variant");
    if (variant && variant.length <= 80 && VARIANT.test(variant)) out.variant = variant;
    return out;
  }
  function tagsOf(el: Element) {
    var out = own(el);
    var wall = el.closest("[data-shipsite-paywall]");
    if (wall && wall !== el) {
      var w = own(wall);
      for (var key in w) if (!(key in out)) out[key] = w[key];
    }
    return out;
  }
  function report(name: string, props: FunnelProps) {
    var body = Object.assign({}, props, { ref: ref });
    state.events.push({ name: name, props: body, at: new Date().toISOString() });
    try {
      trackFn(name, body);
    } catch (e) {}
  }
  function decorate(a: HTMLAnchorElement | null) {
    if (!a || !a.getAttribute || !a.getAttribute("href")) return;
    try {
      var url = new URL(a.getAttribute("href") as string, location.href);
      if (url.origin !== location.origin) return;
      var t = tagsOf(a);
      url.searchParams.set("sfr", ref);
      if (t.offer_id) url.searchParams.set("offer", String(t.offer_id));
      if (t.variant) url.searchParams.set("variant", String(t.variant));
      if (t.moment) url.searchParams.set("moment", String(t.moment));
      var next = url.pathname + url.search + url.hash;
      if (a.getAttribute("href") !== next) a.setAttribute("href", next);
    } catch (e) {}
  }
  function shown(el: Element) {
    if (el.closest("[hidden]") || el.closest('[aria-hidden="true"]')) return false;
    var r = el.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) return false;
    var s = getComputedStyle(el);
    return s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity || 1) > 0;
  }
  var showing = new WeakSet();
  function scan() {
    document.querySelectorAll("[data-shipsite-paywall]").forEach(function (el) {
      var now = shown(el);
      if (now && !showing.has(el)) {
        showing.add(el);
        report("paywall_shown", tagsOf(el));
      } else if (!now && showing.has(el)) showing.delete(el);
    });
    document.querySelectorAll("a[data-shipsite-cta], a[data-shipsite-checkout]").forEach(function (a) {
      decorate(a as HTMLAnchorElement);
    });
  }
  document.addEventListener(
    "click",
    function (event) {
      var target = event.target as Element | null;
      var buy = target && target.closest ? target.closest("a[data-shipsite-checkout]") : null;
      var el = target && target.closest ? target.closest("[data-shipsite-cta], a[data-shipsite-checkout]") : null;
      if (!el) return;
      var a = el.closest("a[href]") as HTMLAnchorElement | null;
      if (a) decorate(a);
      report("cta_click", tagsOf(el));
      // The checkout moment: the visitor pressed upgrade or buy. The Worker
      // adds checkout_started itself when the checkout route is reached.
      if (buy) {
        report("checkout", { plan_id: buy.getAttribute("data-product") || "plus" });
      }
    },
    true,
  );
  var pending = false;
  function later() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () {
      pending = false;
      scan();
    });
  }
  new MutationObserver(later).observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["hidden", "class", "style", "open", "data-state", "aria-hidden"],
  });
  // A card that fades or grows in becomes visible after its last mutation: read it again when the motion ends.
  document.addEventListener("transitionend", later, true);
  document.addEventListener("animationend", later, true);
  window.addEventListener("load", later);
  scan();
  return state;
}

let installed = false;
export function installFunnel() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  installShipsiteFunnel(track);
}
