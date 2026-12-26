// CSP script-src (CSP_SCRIPT_SRC wrangler var):
//   unset / anything else -> no script-src of either kind (the default). The
//                            enforced header still carries base-uri,
//                            object-src, frame-src, frame-ancestors and
//                            form-action on every response.
//   "enforce"             -> script-src joins the enforced header, by an
//                            explicit per-site decision.
// The default used to be Content-Security-Policy-Report-Only with no report
// endpoint: it enforced nothing, reported nowhere, and every browser logged a
// console error about it on every page, which the QA tester reported as the
// site's defect (Mashup Creator run_0a7bd2d5-2e9-infra-qa, 2026-11-14).
// Enforcing by default is not safe yet: the sites' ad and analytics tags load
// scripts the allowlist cannot foresee, and a blocked script is a broken tool
// or lost revenue that nothing on the page reports.
// The enforce allowlist comes from dist/__shipsite/csp.json (written by the
// postbuild generate-csp-manifest.mjs): per-route sha256 hashes for inline
// scripts plus the sanctioned external script hosts, with 'wasm-unsafe-eval'
// and blob: for the in-browser tools (WebAssembly decoders, blob-URL workers
// and audio worklets). A missing manifest or an unmapped route fails open: no
// script-src is sent for that response, with a console note so the gap is
// observable.
import { handleApi } from "./backend/api.mjs";

const cspManifestCache = new WeakMap();

function loadCspManifest(env, requestUrl) {
  let cached = cspManifestCache.get(env.ASSETS);
  if (!cached) {
    cached = env.ASSETS.fetch(new URL("/__shipsite/csp.json", requestUrl))
      .then(async (response) => {
        if (!response.ok) throw new Error(`status_${response.status}`);
        const manifest = await response.json();
        if (!manifest || typeof manifest !== "object" || typeof manifest.routes !== "object" || manifest.routes === null) {
          throw new Error("malformed_manifest");
        }
        return manifest;
      })
      .catch((error) => {
        console.warn(`csp-manifest-unavailable: withholding script-src (fail-open): ${error?.message ?? error}`);
        return null;
      });
    cspManifestCache.set(env.ASSETS, cached);
  }
  return cached;
}

// Request pathname -> manifest route key. Must stay behavior-identical to
// routeKeyForDistPath in scripts/generate-csp-manifest.mjs.
export function cspRouteKey(pathname) {
  let path = pathname;
  if (path.endsWith("/index.html")) path = path.slice(0, -"/index.html".length);
  else if (path.endsWith(".html")) path = path.slice(0, -".html".length);
  while (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  return path === "" ? "/" : path;
}

// huggingface.co answers a model download whose Referer is a *.workers.dev
// page with a 404 and no CORS header, while the same request with no Referer,
// or with a custom-domain or pages.dev Referer, gets its CDN redirect and
// Access-Control-Allow-Origin (measured 2026-11-17). Under
// strict-origin-when-cross-origin every preview's on-device model failed to
// load and the tool fell back silently (Mashup Creator HTDemucs). A page on
// workers.dev (previews, dev Workers, a site with no domain yet) therefore
// sends no Referer off its own origin; a site on its own domain keeps the
// default policy, so ad networks, partners' referral reports and API keys
// restricted by referrer still see where the visitor came from. Must stay
// behavior-identical to referrerPolicyFor in worker.backend.mjs.
export function referrerPolicyFor(requestUrl) {
  let host = "";
  try { host = new URL(requestUrl).hostname.toLowerCase(); } catch { /* unparsable: strictest */ return "same-origin"; }
  return host === "workers.dev" || host.endsWith(".workers.dev") ? "same-origin" : "strict-origin-when-cross-origin";
}

// Search hygiene the asset layer leaves out (claude-seo audit of Beat Maker,
// 2026-11-18). Must stay behavior-identical to the same functions in
// worker.backend.mjs.
// - A visitor or crawler on plain http is sent to https once, permanently.
//   HSTS only works after a first https visit, and http answered 200, so
//   every page also existed at a second, insecure URL. Local hosts
//   (wrangler dev, the local stack) keep http.
export function httpsRedirectFor(requestUrl) {
  let url;
  try { url = new URL(requestUrl); } catch { return null; }
  if (url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || /^[\d.]+$/.test(host) || host.startsWith("[")) return null;
  url.protocol = "https:";
  return url.toString();
}

// - A page or crawler request is moved with 301. Any other method (a
//   webhook or form POST sent to http) gets 308, because a 301 lets the
//   client resend it as a GET without its body.
export function httpsRedirectStatus(method) {
  return method === "GET" || method === "HEAD" ? 301 : 308;
}

// - A production Worker reached on its workers.dev address sends the visitor
//   to the site's own domain (NEXT_PUBLIC_SITE_URL) with the same path and
//   query, so connecting a domain later moves visitors and search ranking to
//   it. Never the other way round, never on the preview (its workers.dev
//   address is the address QA and the owner test), and a request that already
//   carries the domain is served as it is. The https step above has already
//   secured the scheme when this runs.
export function workersDevRedirectFor(requestUrl, siteUrl) {
  let url;
  let site;
  try { url = new URL(requestUrl); } catch { return null; }
  try { site = new URL(siteUrl); } catch { return null; }
  const host = url.hostname.toLowerCase();
  const siteHost = site.hostname.toLowerCase();
  if (!siteHost || host === siteHost) return null;
  if (host !== "workers.dev" && !host.endsWith(".workers.dev")) return null;
  if (url.protocol !== "https:") return null;
  site.protocol = "https:";
  site.pathname = url.pathname;
  site.search = url.search;
  return site.toString();
}

// - Production's www.<domain> is a second address of the same site; P25 has
//   one of the pair redirect to the canonical host, so a www visitor lands on
//   the bare domain with the same path. Only static public pages are moved:
//   an address whose canonical host is uncertain (no dot, a workers.dev or
//   pages.dev host, a port, a non-https scheme, a path) or a request that
//   smells like a signed-in or paid flow (an auth/billing path, a code,
//   token, state or session_id query) is served where it landed instead of
//   redirected. Never on the preview.
export function publicHostRedirect(request, env) {
  if (env.SHIPSITE_ENVIRONMENT !== "production" || !["GET", "HEAD"].includes(request.method)) return null;
  const url = new URL(request.url);
  let site;
  try { site = new URL(env.NEXT_PUBLIC_SITE_URL); } catch { return null; }
  if (site.protocol !== "https:" || site.port || site.pathname !== "/" || url.port || url.protocol !== "https:" ||
      !site.hostname.includes(".") || /(?:^|\.)(?:workers\.dev|pages\.dev|localhost)$/.test(site.hostname)) return null;
  const twin = site.hostname.startsWith("www.") ? site.hostname.slice(4) : "www." + site.hostname;
  if (url.hostname !== twin || !/^\/(?:[a-z0-9-]+\/)*[a-z0-9-]*$|^\/(?:robots\.txt|sitemap\.xml)$/i.test(url.pathname) ||
      /\/(?:api|auth|oauth|callback|login|logout|sign-?in|sign-?up|account|billing|checkout|pay|payment|webhook|admin)(?:\/|$)/i.test(url.pathname) ||
      /(?:^|[?&])(?:code|token|state|session_id)=/i.test(url.search)) return null;
  url.hostname = site.hostname;
  return url.href;
}

// - A hashed stylesheet the current build no longer ships (a deploy raced a
//   page view, or a cached HTML still references the older CSS) answered 404
//   and the page rendered unstyled. Production keeps the last good copy of
//   each public hashed stylesheet in the edge cache: a 404 for one is
//   answered with that exact cached file, and a fresh 200 is written ahead of
//   the next miss. GET only, no query, no authorized or ranged request, and
//   only the public hashed paths (/_next/static chunks and css,
//   /__shipsite/static). Cache availability never blocks asset delivery: any
//   cache error falls through to the asset layer's own answer. The worker
//   then applies its security headers to whichever response this returned.
async function retainedStyle(request, response, env, ctx) {
  const url = new URL(request.url);
  if (env.SHIPSITE_ENVIRONMENT !== "production" || request.method !== "GET" || url.search ||
      request.headers.has("Authorization") || request.headers.has("Range") ||
      !/^\/(?:_next\/static\/(?:chunks|css)|__shipsite\/static)\/(?:recipe\.)?[a-z0-9_-]{8,}\.css$/i.test(url.pathname)) return response;
  try {
    const cache = globalThis.caches?.default;
    if (!cache) return response;
    if (response.status === 404) {
      const old = await cache.match(url.href);
      if (old?.status === 200 && old.headers.get("X-Shipsite-Style") === "1" && /^text\/css\b/i.test(old.headers.get("Content-Type"))) return old;
    }
    if (ctx?.waitUntil && response.status === 200 && /^text\/css\b/i.test(response.headers.get("Content-Type")) &&
        !response.headers.has("Set-Cookie") && !/private|no-store/i.test(response.headers.get("Cache-Control"))) {
      const copy = new Response(response.clone().body, { headers: {
        "Content-Type": "text/css; charset=utf-8", "Cache-Control": "public, max-age=2592000, immutable", "X-Shipsite-Style": "1",
      } });
      ctx.waitUntil(cache.put(url.href, copy).catch(() => {}));
    }
  } catch { /* Cache availability never blocks asset delivery. */ }
  return response;
}

// - The asset layer's trailing-slash redirect (/pricing -> /pricing/) is a
//   307, which says "temporary"; the slash URL is the canonical one for
//   good, so the redirect says so (308 keeps the method like 307 does).
export function permanentRedirectStatus(status) {
  return status === 307 ? 308 : status;
}

// - Next's hashed build output (/_next/static/), and the platform files
//   emit-static-assets.mjs names by their hash (/__shipsite/static/), never
//   change under their name, yet they were served max-age=0, so every page
//   view re-checked every script and stylesheet. Hashed files are cached for
//   a year, on a 304 too, since a revalidation answer replaces the cached
//   headers.
export function cacheControlFor(pathname, status) {
  return (status === 200 || status === 304) && (pathname.startsWith("/_next/static/") || pathname.startsWith("/__shipsite/static/")) ? "public, max-age=31536000, immutable" : null;
}

// - Pre-hydration first-press capture (chg_ux_dc3be6fc8962c62e). Before React
//   hydrates, a click on a tool's primary button or its wheel SVG lands on
//   inert SSR markup and is lost: the visitor's first press does nothing.
//   Authored JSX may never carry an inline <script> (the js_admission check
//   refuses it outside the pinned shell), so this worker — the site runs
//   run_worker_first, every HTML response passes through here — injects the
//   parse-time capture listener into every HTML page. It queues exactly one
//   press (window.__stwSpinQueued) and gives instant visual feedback via the
//   shared .stw-pressing rule; WheelTool's mount effect replays the queued
//   press under the button's own guards (spinningRef / state) once hydration
//   finishes. No `&` in the snippet: it is spliced into HTML as markup.
const STW_CAPTURE_SCRIPT = `(function(){try{if(window.__stwCaptureInit)return;window.__stwCaptureInit=1;document.addEventListener("click",function(ev){try{if(window.__stwHydrated)return;var t=ev.target;if(!t||typeof t.closest!=="function")return;var m=t.closest("[data-tool-primary],[data-wheelsvg]");if(!m)return;window.__stwSpinQueued=true;m.classList.add("stw-pressing");setTimeout(function(){m.classList.remove("stw-pressing")},300)}catch(e){}},true)}catch(e){}})();`;

function injectCapture(response) {
  const ctype = (response.headers.get("Content-Type") ?? "").toLowerCase();
  if (response.status !== 200 || !ctype.includes("text/html")) return response;
  return new HTMLRewriter().on("body", {
    element(el) {
      el.prepend(`<script>${STW_CAPTURE_SCRIPT}</script>`, { html: true });
    },
  }).transform(response);
}

// When CSP is enforced, the injected capture script's hash joins the page's
// script-src: it is present on every HTML page but in no dist file, so the
// build-time manifest can never list it.
let captureHashCache;
async function captureScriptHash() {
  if (!captureHashCache) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(STW_CAPTURE_SCRIPT));
    let bin = "";
    for (const b of new Uint8Array(digest)) bin += String.fromCharCode(b);
    captureHashCache = `sha256-${btoa(bin)}`;
  }
  return captureHashCache;
}

export default {
  async fetch(request, env, ctx) {
    const secureUrl = httpsRedirectFor(request.url);
    if (secureUrl) return new Response(null, { status: httpsRedirectStatus(request.method), headers: { Location: secureUrl, "Cache-Control": "public, max-age=3600" } });
    // The site's own /api routes answer before any shadow-address redirect
    // and before the asset layer: they are never treated as pages, never
    // slash-redirected, and the payment provider's webhook is registered on
    // this Worker's own workers.dev address, so an /api request must be
    // answered on that host too — a 301 here would drop the webhook's
    // signature-verified body.
    const requestPath = new URL(request.url).pathname;
    const isApiRoute = requestPath === "/api" || requestPath.startsWith("/api/");
    // Production-only: the workers.dev shadow address and the www variant of
    // the domain point at the canonical site (P25: one of a domain pair
    // redirects to the canonical form); API routes answer where they are
    // called.
    if (env.SHIPSITE_ENVIRONMENT === "production" && env.NEXT_PUBLIC_SITE_URL && !isApiRoute) {
      // Both aliases of the canonical host: the production workers.dev
      // address and the www.<domain> twin (static public pages only, and
      // never when the configured canonical host is uncertain).
      const siteUrl = workersDevRedirectFor(request.url, env.NEXT_PUBLIC_SITE_URL) || publicHostRedirect(request, env);
      if (siteUrl) return new Response(null, { status: 301, headers: { Location: siteUrl, "Cache-Control": "public, max-age=3600" } });
    }
    if (isApiRoute) {
      const response = await handleApi(request, env);
      const headers = new Headers(response.headers);
      headers.set("X-Content-Type-Options", "nosniff");
      headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
      headers.set("Referrer-Policy", referrerPolicyFor(request.url));
      headers.set("Cache-Control", "no-store");
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    }
    const response = await env.ASSETS.fetch(request);
    // Production only: a missing public hashed stylesheet is answered with
    // the last good edge-cached copy, and every fresh copy is cached ahead of
    // the next miss. Awaits before the headers below are applied, so a
    // restored response carries the same security headers as a fresh one.
    const assetResponse = await retainedStyle(request, response, env, ctx);
    // The pre-hydration capture listener rides along on every HTML page
    // (injectCapture is a no-op on scripts, styles, assets and non-200s);
    // its response carries the same status and headers, which the block
    // below then adjusts as usual.
    const withCapture = injectCapture(assetResponse);
    const headers = new Headers(withCapture.headers);
    const cacheControl = cacheControlFor(new URL(request.url).pathname, assetResponse.status);
    if (cacheControl) headers.set("Cache-Control", cacheControl);
    // The assets layer answers a miss (404) with no Content-Type header at
    // all. Paired with the nosniff header this worker always sets, firefox
    // reports any such script/style miss as `blocked due to MIME type ("")
    // mismatch` — which reads like a serving bug and buried a propagation
    // 404 behind a MIME mystery (run_2873ca24-9c0-infra, 2026-08-12). A body
    // without a declared type is served as plain text, so the block message
    // names an honest type and the 404 stays diagnosable as a 404.
    if (!headers.has("Content-Type")) headers.set("Content-Type", "text/plain; charset=utf-8");
    const preview = env.SHIPSITE_ENVIRONMENT === "preview";
    headers.set("Content-Security-Policy", `base-uri 'self'; object-src 'none'; frame-src 'self' https://www.youtube-nocookie.com; frame-ancestors ${preview ? "https://shipsite.ai https://www.shipsite.ai" : "'none'"}; form-action 'self' https://accounts.google.com https://connect.stripe.com`);
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
    headers.set("X-Content-Type-Options", "nosniff");
    if (!preview) headers.set("X-Frame-Options", "DENY");
    else headers.delete("X-Frame-Options");
    headers.set("Referrer-Policy", referrerPolicyFor(request.url));
    headers.set("Permissions-Policy", "camera=(), microphone=(self), geolocation=()");
    if (env.CF_VERSION_METADATA?.id) headers.set("X-Shipsite-Worker-Version", env.CF_VERSION_METADATA.id);
    const enforceScriptSrc = String(env.CSP_SCRIPT_SRC ?? "").toLowerCase() === "enforce";
    if (enforceScriptSrc && (headers.get("Content-Type") ?? "").toLowerCase().includes("text/html")) {
      const manifest = await loadCspManifest(env, request.url);
      // Unknown paths serve the exported 404 page, so its hashes are the
      // right ones for every 404 response regardless of the requested path.
      const routeKey = assetResponse.status === 404 ? "/404" : cspRouteKey(new URL(request.url).pathname);
      const hashes = manifest?.routes?.[routeKey];
      if (Array.isArray(hashes)) {
        const hosts = Array.isArray(manifest.hosts) ? manifest.hosts : [];
        const scriptSrc = ["script-src 'self' 'wasm-unsafe-eval' blob:", ...hosts, ...hashes.map((hash) => `'${hash}'`), await captureScriptHash()].join(" ");
        headers.set("Content-Security-Policy", `${headers.get("Content-Security-Policy")}; ${scriptSrc}; worker-src 'self' blob:`);
      } else if (manifest) {
        console.warn(`csp-route-unmapped:${routeKey} — withholding script-src (fail-open)`);
      }
    }
    const status = permanentRedirectStatus(assetResponse.status);
    return new Response(withCapture.body, { status, statusText: status === assetResponse.status ? assetResponse.statusText : "Permanent Redirect", headers });
  },
};
