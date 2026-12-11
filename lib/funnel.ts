"use client";

// The selling funnel's page-side helper (owner-accounts.md, "Events"): one
// track() that queues the event in memory and POSTs it to the site's own
// /api/_site/events route (fetch keepalive, so a cta_click survives the
// checkout redirect), and the funnel delegate installShipsiteFunnel(track)
// copied verbatim from the plan (TS annotations only): paywall_shown on a
// data-shipsite-paywall card's becoming visible (once per visible period,
// deduped per element), cta_click on any a[data-shipsite-cta] click, and
// checkout links decorated with sfr/offer/variant/moment. backend/pay.mjs's
// worker-side events (checkout_started, checkout_completed, purchase, refund)
// are the Worker's own word about a payment and are never sent from here.

export type FunnelProps = Record<string, string>;

type Track = (name: string, props?: FunnelProps) => void;

type FunnelState = {
  version: string;
  ref: string;
  events: Array<{ name: string; props: FunnelProps; at: string }>;
};

declare global {
  interface Window {
    __shipsiteEvents?: Array<{ name: string; props: FunnelProps; path: string; sid: string; at: string }>;
    __shipsiteFunnel?: unknown;
    clarity?: (action: string, ...args: unknown[]) => void;
  }
}

const EVENT_NAME = /^[a-z][a-z0-9_]{1,39}$/;

// One funnel event: queued in memory for the page's own reading and sent to
// the Worker's /api/_site/events route. keepalive lets the send survive the
// checkout redirect; the response body is cancelled, never read.
export function track(name: string, props: FunnelProps = {}): void {
  if (typeof window === "undefined" || !EVENT_NAME.test(name)) return;
  const event = { name, props, path: location.pathname, sid: "", at: new Date().toISOString() };
  (window.__shipsiteEvents ??= []).push(event);
  try {
    // owner-accounts.md, "Events" (2): mirror every event to the analytics
    // platforms the page loads, so Clarity's recordings can be found by what
    // the visitor did (Studio opens them filtered on task_start, checkout).
    // No-op on preview, where Clarity is not loaded.
    window.clarity?.("event", name);
    window.clarity?.("set", "funnel_step", name);
  } catch {
    // Clarity absent or blocked: the queue and the POST carry the event.
  }
  try {
    void fetch("/api/_site/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(event),
      keepalive: true,
    }).then(
      (res) => res.body?.cancel(),
      () => {}
    );
  } catch {
    // Offline or the page is unloading: the in-memory queue keeps the event.
  }
}

function installShipsiteFunnel(track: Track): unknown | null {
  if (typeof window === "undefined" || typeof document === "undefined") return null;
  if (window.__shipsiteFunnel) return window.__shipsiteFunnel;
  var MOMENTS = ["wait", "limit", "result", "export", "return", "page"];
  var TAG = /^[a-z0-9][a-z0-9_.-]{0,39}$/i;
  var VARIANT = /^(?:[a-z0-9][a-z0-9_.-]{0,39}|[a-z][a-z0-9_]{2,15}:[a-z][a-z0-9_]{0,7}(?:,[a-z][a-z0-9_]{2,15}:[a-z][a-z0-9_]{0,7})*)$/;
  var ref = Array.from(crypto.getRandomValues(new Uint8Array(8)), function (b) {
    return b.toString(16).padStart(2, "0");
  }).join("");
  var state: FunnelState = { version: "selling-funnel.v1", ref: ref, events: [] };
  window.__shipsiteFunnel = state;
  function own(el: Element): Record<string, string> {
    var out: Record<string, string> = {};
    var moment = el.getAttribute("data-shipsite-moment");
    if (moment && MOMENTS.indexOf(moment) >= 0) out.moment = moment;
    var offer = el.getAttribute("data-shipsite-offer");
    if (offer && TAG.test(offer)) out.offer_id = offer;
    var variant = el.getAttribute("data-shipsite-variant");
    if (variant && variant.length <= 80 && VARIANT.test(variant)) out.variant = variant;
    return out;
  }
  function tagsOf(el: Element): Record<string, string> {
    var out = own(el);
    var wall = el.closest("[data-shipsite-paywall]");
    if (wall && wall !== el) {
      var w = own(wall);
      for (var key in w) if (!(key in out)) out[key] = w[key];
    }
    return out;
  }
  function report(name: string, props: FunnelProps): void {
    var body = Object.assign({}, props, { ref: ref });
    state.events.push({ name: name, props: body, at: new Date().toISOString() });
    try {
      track(name, body);
    } catch (e) {}
  }
  function decorate(a: HTMLAnchorElement | null): void {
    if (!a || !a.getAttribute || !a.getAttribute("href")) return;
    try {
      var url = new URL(a.getAttribute("href") as string, location.href);
      if (url.origin !== location.origin) return;
      var t = tagsOf(a);
      url.searchParams.set("sfr", ref);
      if (t.offer_id) url.searchParams.set("offer", t.offer_id);
      if (t.variant) url.searchParams.set("variant", t.variant);
      if (t.moment) url.searchParams.set("moment", t.moment);
      var next = url.pathname + url.search + url.hash;
      if (a.getAttribute("href") !== next) a.setAttribute("href", next);
    } catch (e) {}
  }
  function shown(el: Element): boolean {
    if (el.closest("[hidden]") || el.closest('[aria-hidden="true"]')) return false;
    var r = el.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) return false;
    var s = getComputedStyle(el);
    return s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity || 1) > 0;
  }
  var showing = new WeakSet();
  function scan(): void {
    document.querySelectorAll("[data-shipsite-paywall]").forEach(function (el) {
      var now = shown(el);
      if (now && !showing.has(el)) {
        showing.add(el);
        report("paywall_shown", tagsOf(el));
      } else if (!now && showing.has(el)) showing.delete(el);
    });
    document.querySelectorAll("a[data-shipsite-cta]").forEach(function (a) {
      decorate(a as HTMLAnchorElement);
    });
  }
  document.addEventListener(
    "click",
    function (event) {
      var target = event.target as Element | null;
      var el = target && target.closest ? target.closest("[data-shipsite-cta]") : null;
      if (!el) return;
      var a = el.closest("a[href]");
      if (a) decorate(a as HTMLAnchorElement);
      report("cta_click", tagsOf(el));
      // owner-accounts.md "Events": the checkout event is the checkout click
      // itself, through the same helper. Every checkout link carries
      // data-shipsite-checkout with its tier id in data-product (the pricing
      // page's buy buttons, a paywall card's button), so one check here covers
      // them all; cta_click above is the card's own click and stays as it is.
      var box: Element | null = el.hasAttribute("data-shipsite-checkout")
        ? el
        : a && a.hasAttribute("data-shipsite-checkout")
          ? (a as Element)
          : null;
      if (box) {
        var cprops = tagsOf(box);
        var plan = box.getAttribute("data-product");
        if (plan) cprops.plan = plan;
        report("checkout", cprops);
        // Owner request orq_ripu7k21gj (conversion step 8, Recovery): the
        // visitor clicked the buy button but the payment has not happened yet.
        // Record the plan they left behind in this browser so RecoveryOffer
        // can bring exactly that offer back on their next visit. First-party
        // data, this browser only; RecoveryOffer clears it once shown.
        try {
          if (plan) {
            window.localStorage.setItem(
              "stw:abandonedCheckout",
              JSON.stringify({ plan: plan, at: Date.now() })
            );
          }
        } catch (_e) {
          /* private mode: recovery simply does not fire */
        }
      }
    },
    true
  );
  var pending = false;
  function later(): void {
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
  // A card that fades or grows in becomes visible after its last mutation: read it again when the motion ends
  document.addEventListener("transitionend", later, true);
  document.addEventListener("animationend", later, true);
  window.addEventListener("load", later);
  scan();
  return state;
}

let installed = false;

/** Install once per page load (idempotent). Called from components/Funnel.tsx. */
export function initShipsiteFunnel(): void {
  if (installed || typeof window === "undefined") return;
  installed = true;
  installShipsiteFunnel(track);
}
