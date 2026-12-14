import { json, hex, accountGate, currentAccount, wantsHtml } from "./util.mjs";
import { recordWorkerEvent } from "./events.mjs";

// Selling used to run on the owner's Creem account (the payment platform this
// plan chose): Free $0; Plus $5/month, first month $2.99 for new customers
// until INTRO_ENDS_AT; Plus $48/year billed yearly.
const TIERS = {
  plus: { billing: "month", productVar: "PLUS_MONTHLY_PRODUCT_ID", introVar: "PLUS_MONTHLY_INTRO_PRODUCT_ID" },
  "plus-annual": { billing: "year", productVar: "PLUS_ANNUAL_PRODUCT_ID" },
};

// Owner decision (2026-12-01, request orq_r1swogb71k): sell optional Plus
// again per the pricing contract (monetization/1.2) — a free core plus Plus
// at $5/month ($2.99 first month) or $48/year. A real checkout completes only
// once the payment platform is configured; a signed-out visitor is gated to
// sign-in first (accountGate in util.mjs).

// The pricing contract's per-plan limits (monetization/1.2): free keeps
// everything on the device (no cloud wheels, no collected results, no AI
// ideas); Plus syncs 20 wheels, collects 100 participant results a month
// and generates 50 AI entry ideas a month. These are the exact numbers the
// plan answer publishes and the store routes enforce.
const FREE_LIMITS = {
  metered_units_per_month: 0,
  cloud_wheels: 0,
  collected_results_per_month: 0,
  ai_ideas_per_month: 0,
};
const PLUS_LIMITS = {
  metered_units_per_month: 50,
  cloud_wheels: 20,
  collected_results_per_month: 100,
  ai_ideas_per_month: 50,
};

// The contract's first-period offer (Plus, new customers only): the same
// end the contract sells, published as offers[].ends_at and active until it
// passes, so the urgency the pages show has a backend fact behind it.
export function introOffer(env) {
  const end = env.INTRO_ENDS_AT ? Date.parse(env.INTRO_ENDS_AT) : NaN;
  if (Number.isNaN(end)) return null;
  return {
    plan: "plus",
    kind: "first_period_price",
    price_usd: 2.99,
    label: "$2.99 for your first month — new customers only, then $5/month",
    ends_at: new Date(end).toISOString(),
    first_purchase_only: true,
    // Owner request orq_r1c8hintnw: the offer carries a 14-day money-back
    // guarantee (European market practice), on the contract itself so every
    // surface that reads it can show the same number.
    money_back_days: 14,
    active: Date.now() < end,
  };
}

export function tierLimits(tier) {
  return tier && tier.startsWith("plus") ? PLUS_LIMITS : FREE_LIMITS;
}

// The caller's paid tier: their latest order still inside its paid period.
// A canceled plan runs to the end of the period the buyer paid for.
export async function paidTier(env, account) {
  if (!account || !env.DB) return null;
  const now = new Date().toISOString();
  const { results } = await env.DB.prepare(
    `SELECT tier FROM orders
     WHERE account_id = ? AND status IN ('active', 'canceled')
       AND (current_period_end IS NULL OR current_period_end > ?)
     ORDER BY created_at DESC LIMIT 1`
  )
    .bind(account.id, now)
    .all();
  return results && results[0] ? results[0].tier : null;
}

export async function generationsUsed(env, account) {
  if (!env.DB || !account) return 0;
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);
  const { results } = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM generations WHERE account_id = ? AND created_at >= ?"
  )
    .bind(account.id, monthStart.toISOString())
    .all();
  return results && results[0] ? results[0].n : 0;
}

export async function recordGeneration(env, accountId, kind) {
  if (!env.DB || !accountId) return;
  await env.DB.prepare("INSERT INTO generations (id, account_id, kind, created_at) VALUES (?, ?, ?, ?)")
    .bind(`gen_${hex(16)}`, accountId, kind, new Date().toISOString())
    .run();
}

async function creem(env, path, options = {}) {
  const base = env.PAYMENT_API_BASE || "https://test-api.creem.io/v1";
  const res = await fetch(base + path, {
    method: options.method || "GET",
    headers: {
      "x-api-key": env.PAYMENT_API_KEY || "",
      "Content-Type": "application/json",
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  return { ok: res.ok, status: res.status, data };
}

function eventTypeName(event) {
  return event.eventType || event.event || event.type || "";
}

function eventObject(event) {
  return event.object || (event.data && event.data.object) || event.data || {};
}

// Grants a completed checkout: finds the pending order by checkout id, fills
// the provider ids and the period end, and keeps the customer on the account.
async function applyCheckout(env, checkout) {
  if (!env.DB || !checkout) return false;
  const meta = checkout.metadata || {};
  // Guest orders carry no account_id: the paid email (from the provider's
  // customer record) is what a verified Google account later matches on
  // restore. A signed-in buyer's order keeps linking to their account.
  const accountId = meta.account_id || null;
  const checkoutId = checkout.id;
  if (!checkoutId) return false;
  const { results } = await env.DB.prepare(
    "SELECT id, status FROM orders WHERE provider_checkout_id = ? ORDER BY created_at DESC LIMIT 1"
  )
    .bind(checkoutId)
    .all();
  const order = results && results[0];
  if (!order) return false;
  if (checkout.status && checkout.status !== "completed") return false;
  const sub = checkout.subscription || null;
  const customer = checkout.customer || {};
  const email = (customer && customer.email) || checkout.email || null;
  await env.DB.prepare(
    `UPDATE orders SET status = 'active',
       provider_order_id = ?, provider_subscription_id = ?, provider_customer_id = ?,
       current_period_end = ?, email = COALESCE(email, ?), updated_at = ?
     WHERE id = ?`
  )
    .bind(
      (checkout.order && checkout.order.id) || null,
      (sub && sub.id) || null,
      customer.id || null,
      (sub && sub.current_period_end_date) || null,
      email,
      new Date().toISOString(),
      order.id
    )
    .run();
  if (accountId && customer.id) {
    await env.DB.prepare("UPDATE accounts SET creem_customer_id = ? WHERE id = ? AND (creem_customer_id IS NULL OR creem_customer_id = '')")
      .bind(customer.id, accountId)
      .run();
  }
  return true;
}

// Subscription lifecycle: paid periods extend, cancellations let the plan run
// to the end of the period the buyer paid for.
async function applySubscription(env, sub) {
  if (!env.DB || !sub || !sub.id) return false;
  const status = String(sub.status || "").toLowerCase();
  const newStatus = status === "canceled" || status === "expired" ? "canceled" : "active";
  await env.DB.prepare(
    "UPDATE orders SET status = ?, current_period_end = COALESCE(?, current_period_end), updated_at = ? WHERE provider_subscription_id = ?"
  )
    .bind(newStatus, sub.current_period_end_date || null, new Date().toISOString(), sub.id)
    .run();
  return true;
}

async function applyRefund(env, obj) {
  if (!env.DB || !obj) return false;
  const orderId = (obj.order && obj.order.id) || obj.order_id || obj.id;
  if (!orderId) return false;
  await env.DB.prepare("UPDATE orders SET status = 'refunded', updated_at = ? WHERE provider_order_id = ?")
    .bind(new Date().toISOString(), orderId)
    .run();
  return true;
}

async function handlePlan(request, env, url) {
  const sessionId = url.searchParams.get("session_id");
  if (sessionId && env.DB) {
    const read = async () => {
      const { results } = await env.DB.prepare(
        "SELECT tier, status FROM orders WHERE provider_checkout_id = ? ORDER BY created_at DESC LIMIT 1"
      )
        .bind(sessionId)
        .all();
      return (results && results[0]) || null;
    };
    let order = await read();
    // The return route redirects here before any provider round-trip, so
    // this fetch is where the buyer's checkout gets settled if the webhook
    // has not landed yet (the webhook stays the source of truth).
    if (order && order.status === "pending" && env.PAYMENT_API_KEY) {
      const got = await creem(env, `/checkouts/${encodeURIComponent(sessionId)}`);
      if (got.ok && got.data) {
        await applyCheckout(env, got.data);
        order = (await read()) || order;
      }
    }
    const status = order ? order.status : "pending";
    return json({
      status,
      plan: status === "active" || status === "canceled" ? order.tier : null,
      paid: status === "active",
    });
  }
  const account = await currentAccount(env, request);
  const tier = await paidTier(env, account);
  const used = account ? await generationsUsed(env, account) : 0;
  // GET /api/pay/plan is the fact sheet QA and the pricing page read: every
  // tier's price and limits, straight from the contract constants above, and
  // the intro offer with the contract's own end (offers[].ends_at, active
  // until then).
  const offer = introOffer(env);
  return json({
    paid: Boolean(tier),
    plan: tier || null,
    limits: tierLimits(tier),
    used: { metered_units_this_month: used },
    offers: offer ? [offer] : [],
    plans: {
      free: { name: "Free", price_usd: 0, billing_period: null, limits: FREE_LIMITS },
      plus: {
        name: "Plus",
        price_usd: 5,
        billing_period: "month",
        intro: offer
          ? {
              price_usd: offer.price_usd,
              ends_at: offer.ends_at,
              active: offer.active,
              first_purchase_only: true,
            }
          : null,
        money_back_days: 14,
        limits: PLUS_LIMITS,
      },
      "plus-annual": {
        name: "Plus yearly",
        price_usd: 48,
        billing_period: "year",
        money_back_days: 14,
        // The pricing page's "about $4/month": 48 / 12.
        monthly_equivalent_usd: 4,
        limits: PLUS_LIMITS,
      },
    },
  });
}

// The checkout's first screen (owner request orq_rjjt0mz1cz, chg_ux_740a3d297db089df):
// a browser navigation gets this self-contained page instead of waiting on
// the provider round-trip — the provider checkout is created from the page
// itself once it has painted. No external assets, no fonts, no third-party
// request before first paint: everything the buyer sees is in this one
// response. The countdown is the contract's own fixed end (INTRO_ENDS_AT),
// so it can never reset; the only promise is the real 14-day money-back.
function checkoutScreen(env, url, plan, error) {
  const annual = plan === "plus-annual";
  const months = ["January", "February", "March", "April", "May", "June", "July",
    "August", "September", "October", "November", "December"];
  const end = env.INTRO_ENDS_AT ? Date.parse(env.INTRO_ENDS_AT) : NaN;
  const countdown =
    !annual && !Number.isNaN(end) && Date.now() < end
      ? `<p class="ends">Intro price ends ${months[new Date(end).getUTCMonth()]} ${new Date(end).getUTCDate()}, ${new Date(end).getUTCFullYear()} — ${Math.max(1, Math.ceil((end - Date.now()) / 86400000))} days left.</p>`
      : "";
  const fail = error
    ? `<p class="err" role="alert">${error.message || "Checkout could not start."}</p>`
    : "";
  const price = annual ? "$48/year" : "$2.99 for your first month";
  const terms = annual
    ? "Billed once a year — about $4 a month."
    : "Then $5/month. New customers only.";
  return new Response(
`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Checkout — Spin The Wheel Plus</title>
<style>
body { margin:0; min-height:100vh; display:grid; place-items:center; padding:24px;
  background:#0F2B23; color:#F4EFE3; font:16px/1.5 "Atkinson Hyperlegible", system-ui, -apple-system, "Segoe UI", sans-serif }
.card { max-width:430px; width:100%; background:#17402F; border:1px solid #2A5A44; border-radius:16px; padding:28px 26px }
.eyebrow { margin:0 0 4px; font-size:13px; letter-spacing:.08em; text-transform:uppercase; color:#E8896B }
h1 { margin:0 0 12px; font-size:26px; line-height:1.2; color:#FFC24B }
.price { margin:0; font-size:22px; font-weight:700 }
.terms { margin:2px 0 14px; color:#CBDDD2 }
.benefits { margin:0 0 14px; padding:0; list-style:none }
.benefits li { padding:6px 0 6px 26px; position:relative }
.benefits li::before { content:"✓"; position:absolute; left:2px; color:#FFC24B; font-weight:700 }
.guarantee { margin:0 0 10px; padding:10px 12px; background:#1D4A38; border-radius:10px; font-size:14px }
.ends { margin:0 0 10px; font-size:14px; color:#E8896B }
.err { margin:0 0 10px; padding:10px 12px; background:#4A2430; border-radius:10px; font-size:14px; color:#FFD9D9 }
.go { display:block; width:100%; margin-top:14px; min-height:48px; border:0; border-radius:999px;
  background:#FFC24B; color:#14231C; font:inherit; font-weight:700; font-size:17px; cursor:pointer }
.go:disabled { opacity:.7 }
.go.google { background:#F6F1E4 }
.signin { margin:12px 0 0; padding:10px 12px; background:#1D4A38; border-radius:10px; font-size:14px; color:#F4EFE3 }
.fine { margin:12px 0 0; font-size:13px; color:#9FB8AC }
.fine a { color:#FFC24B }
</style>
</head>
<body>
<main class="card">
<p class="eyebrow">Spin The Wheel</p>
<h1>${annual ? "Get Plus yearly" : "Get Plus"}</h1>
<p class="price">${price}</p>
<p class="terms">${terms}</p>
<ul class="benefits">
<li>50 AI entry ideas a month</li>
<li>20 wheels synced to your account</li>
<li>100 collected results a month</li>
</ul>
<p class="guarantee"><strong>14-day money-back guarantee</strong> — cancel within 14 days of paying for a full refund.</p>
${countdown}
${fail}
<button class="go" id="go" type="button">Continue to secure payment</button>
<p class="signin" id="signin" hidden>One quick sign-in with Google keeps your plan with your account — the checkout opens right after, and you come straight back here.</p>
<p class="fine">Secure payment on Creem. You come straight back to the site afterwards.</p>
<noscript><p class="fine"><a href="/pricing/">Back to pricing</a></p></noscript>
</main>
<script>
(function(){
var b=document.getElementById("go");
function go(){
b.disabled=true;b.textContent="Opening secure checkout…";
var done=null,timer=null,opts={method:"POST",credentials:"same-origin"};
if(window.AbortController){done=new AbortController();opts.signal=done.signal;timer=setTimeout(function(){done.abort()},15000)}
fetch("/api/pay/checkout?plan=${plan}",opts)
.then(function(r){return r.json().then(function(j){return[r.status,j]})})
.then(function(a){clearTimeout(timer);var s=a[0],j=a[1]||{};
if(j.url){location.replace(j.url);return}
if(s===401){
// Stay on this screen and ask: the old silent redirect to Google read as a
// dead click — the visitor left the offer mid-flow and never came back.
signedOut=true;b.disabled=false;b.className="go google";b.textContent="Continue with Google";n.hidden=false;return}
b.disabled=false;b.textContent=j.message||"Could not open checkout — tap to try again.";
})
.catch(function(){clearTimeout(timer);b.disabled=false;b.textContent="Network problem — tap to try again."});
}
var n=document.getElementById("signin");
var signedOut=false;
var start="/api/auth/google/start?returnTo="+encodeURIComponent(location.pathname+location.search);
b.addEventListener("click",function(){if(signedOut){location.href=start}else{go()}});
go();
})();
</script>
</body>
</html>`,
    {
      status: 200,
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
    }
  );
}

async function handleCheckout(request, env, url) {
  const plan = url.searchParams.get("plan") || "plus";
  const spec = TIERS[plan];
  // Owner request orq_rjjt0mz1cz: every checkout a browser opens is counted —
  // the buy links are navigations, so this is the "Get Plus" click. The
  // screen's own creation fetch below is not a second open.
  const navigate = request.method === "GET" && wantsHtml(request);
  if (navigate) {
    await recordWorkerEvent(env, "checkout_open", url.pathname, {
      plan,
      billing: spec ? spec.billing : null,
    });
  }
  if (!spec) return json({ error: "unknown_plan", message: "That plan does not exist." }, 404);
  // No third-party round-trip before first paint (orq_rjjt0mz1cz): the
  // browser gets the checkout's first screen straight away and creates the
  // provider checkout from the page itself once it has painted.
  if (navigate) return checkoutScreen(env, url, plan, null);
  const fail = async (code, status, extra) => {
    // Every checkout error is counted (orq_rjjt0mz1cz).
    await recordWorkerEvent(env, "checkout_error", url.pathname, { plan, error: code });
    return json({ error: code, ...(extra || {}) }, status);
  };
  const account = await currentAccount(env, request);
  if (!env.PAYMENT_API_KEY) return fail("payments_not_configured", 503);
  if (!env.DB) return fail("storage_unavailable", 503);

  // The first month at the intro price is for first-time customers only:
  // the checkout picks the intro product when the buyer never paid and the
  // offer has not ended (the end also lives on the product at the provider,
  // restricted to a first transaction, so a guest cannot re-earn it either).
  // A signed-out visitor may buy as a guest (post-launch finding: never
  // require login to buy): the order starts without an account, records the
  // paid email on completion, and a verified Google account can restore it
  // later server-side.
  let everPaid = false;
  if (account) {
    const { results } = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM orders WHERE account_id = ? AND status IN ('active', 'canceled', 'refunded')"
    )
      .bind(account.id)
      .all();
    everPaid = Boolean(results && results[0] && results[0].n > 0);
  }
  const introEnds = env.INTRO_ENDS_AT ? Date.parse(env.INTRO_ENDS_AT) : 0;
  let productId = env[spec.productVar];
  if (plan === "plus" && !everPaid && introEnds && Date.now() < introEnds && env[spec.introVar]) {
    productId = env[spec.introVar];
  }
  if (!productId) return fail("product_not_configured", 503);

  const origin = env.NEXT_PUBLIC_SITE_URL || url.origin;
  const created = await creem(env, "/checkouts", {
    method: "POST",
    body: {
      product_id: productId,
      request_id: `${account ? account.id : "guest"}_${Date.now()}`,
      success_url: `${origin}/api/pay/return`,
      metadata: account
        ? { account_id: account.id, tier: plan, billing: spec.billing }
        : { tier: plan, billing: spec.billing },
      ...(account ? { customer: { email: account.email } } : {}),
    },
  });
  const checkout = created.data;
  if (!created.ok || !checkout || !checkout.checkout_url) {
    return fail("checkout_failed", 502, { detail: checkout || null });
  }
  await env.DB.prepare(
    "INSERT INTO orders (id, account_id, tier, billing, status, provider, provider_checkout_id, created_at) VALUES (?, ?, ?, ?, 'pending', 'creem', ?, ?)"
  )
    .bind(`ord_${hex(16)}`, account ? account.id : null, plan, spec.billing, checkout.id, new Date().toISOString())
    .run();
  await recordWorkerEvent(env, "checkout_started", url.pathname, {
    plan,
    billing: spec.billing,
    intro: productId !== env[spec.productVar],
  });
  if (request.method === "GET") {
    return new Response(null, {
      status: 302,
      headers: { Location: checkout.checkout_url, "Cache-Control": "no-store" },
    });
  }
  return json({ url: checkout.checkout_url, id: checkout.id });
}

async function handleReturn(request, env, url) {
  // Creem sends the buyer back with ?checkout_id=... The settle used to wait
  // on a Creem GET here — the blocking round-trip behind the ~2s dead page —
  // so the redirect now answers at once and /pricing/ settles the checkout
  // client-side (handlePlan's session_id branch) after it has painted
  // (orq_rjjt0mz1cz, chg_ux_740a3d297db089df). The webhook stays the source
  // of truth.
  const checkoutId = url.searchParams.get("checkout_id") || url.searchParams.get("checkout");
  const target = new URL("/pricing/", env.NEXT_PUBLIC_SITE_URL || url.origin);
  if (checkoutId) target.searchParams.set("checkout", checkoutId);
  return new Response(null, { status: 302, headers: { Location: target.toString(), "Cache-Control": "no-store" } });
}

async function handlePortal(request, env, url) {
  const account = await currentAccount(env, request);
  if (!account) return accountGate(request, url);
  if (!account.creem_customer_id) {
    if (url && request.method === "GET" && (request.headers.get("sec-fetch-mode") === "navigate")) {
      return new Response(null, {
        status: 302,
        headers: { Location: new URL("/pricing/", url.origin).toString(), "Cache-Control": "no-store" },
      });
    }
    return json({ error: "no_purchase", message: "No purchase on this account yet." }, 404);
  }
  if (!env.PAYMENT_API_KEY) return json({ error: "payments_not_configured" }, 503);
  const created = await creem(env, "/customers/billing", {
    method: "POST",
    body: { customer_id: account.creem_customer_id },
  });
  const link = created.data && created.data.customer_portal_link;
  if (created.ok && link) {
    return new Response(null, { status: 302, headers: { Location: link, "Cache-Control": "no-store" } });
  }
  return json({ error: "portal_failed", detail: created.data || null }, 502);
}

async function handleWebhook(request, env) {
  const secret = env.PAYMENT_WEBHOOK_SECRET;
  const raw = await request.text();
  const signature = request.headers.get("creem-signature") || "";
  if (!secret) return json({ error: "webhook_not_configured" }, 503);
  // Creem signs webhooks with hex HMAC-SHA256 over the raw body.
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw));
  const expected = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (signature !== expected) return json({ error: "invalid_signature" }, 401);

  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    return json({ error: "invalid_json" }, 400);
  }

  if (env.DB) {
    const eventId = event.id || `evt_${hex(16)}`;
    const { results } = await env.DB.prepare("SELECT id FROM processed_events WHERE id = ?").bind(eventId).all();
    if (results && results[0]) return json({ ok: true, duplicate: true });
    await env.DB.prepare("INSERT INTO processed_events (id, applied_at) VALUES (?, ?)")
      .bind(eventId, new Date().toISOString())
      .run();
  }

  const type = eventTypeName(event);
  const obj = eventObject(event);
  try {
    if (type === "checkout.completed") {
      const granted = await applyCheckout(env, obj);
      if (granted) {
        // Once per checkout: the webhook's processed_events dedupe above
        // keeps the return route from writing this a second time.
        const meta = (obj && obj.metadata) || {};
        await recordWorkerEvent(env, "checkout_completed", "/api/pay/webhook", {
          plan: meta.tier || "plus",
          billing: meta.billing || null,
        });
        // The funnel's "Paid" step (owner request orq_rl7qmst162): the
        // Worker's own purchase event, with the tier and the amount paid —
        // the contract price, at the intro $2.99 only for the account's
        // first order (the same first-purchase rule the checkout uses).
        const tier = meta.tier === "plus-annual" ? "plus-annual" : "plus";
        let amountUsd = tier === "plus-annual" ? 48 : 5;
        if (tier === "plus" && env.DB && meta.account_id) {
          const prior = await env.DB.prepare(
            "SELECT COUNT(*) AS n FROM orders WHERE account_id = ? AND status IN ('active', 'canceled', 'refunded') AND provider_checkout_id <> ?"
          )
            .bind(meta.account_id, obj.id || null)
            .all();
          if (!(prior.results && prior.results[0] && prior.results[0].n > 0)) amountUsd = 2.99;
        }
        await recordWorkerEvent(env, "purchase", "/api/pay/webhook", {
          plan: tier,
          billing: meta.billing || null,
          amount_usd: amountUsd,
        });
      }
    }
    else if (type.startsWith("subscription")) await applySubscription(env, obj);
    else if (type === "refund.created") {
      const refunded = await applyRefund(env, obj);
      if (refunded) {
        // The refund side of the paid funnel: the tier and the amount that
        // went back, at this site's own contract prices.
        const meta = (obj && obj.metadata) || {};
        const tier = meta.tier === "plus-annual" ? "plus-annual" : "plus";
        await recordWorkerEvent(env, "refund", "/api/pay/webhook", {
          plan: tier,
          billing: meta.billing || null,
          amount_usd: tier === "plus-annual" ? 48 : 5,
        });
      }
    }
  } catch (err) {
    return json({ ok: false, error: "apply_failed", message: String(err && err.message) }, 500);
  }
  return json({ ok: true });
}

// GET /api/pay/status: the payments fact sheet the site's tooling reads —
// whether a checkout can be created and which mode it would charge in. The
// mode follows the environment's configured API base (the preview's test
// base, production's live base), never by which keys happen to exist.
export function handleStatus(env) {
  const base = typeof env.PAYMENT_API_BASE === "string" ? env.PAYMENT_API_BASE : "";
  const products = {};
  for (const [tier, spec] of Object.entries(TIERS)) {
    const id = env[spec.productVar];
    if (id) products[tier] = id;
  }
  return json({
    keysBound: Boolean(env.PAYMENT_API_KEY),
    mode: base.includes("test-api") ? "test" : "live",
    project: env.SHIPSITE_PROJECT_ID || null,
    products,
  });
}

export async function handlePay(request, env, url, path) {
  if (path === "/api/pay/status" && request.method === "GET") return handleStatus(env);

  // POST /api/pay/restore: a signed-in Google account claims the purchases
  // made as a guest with its email. The match is server-side against the
  // verified identity's email — nothing is granted from a return URL — and
  // linking the guest orders to this account makes paidTier() return the
  // entitlement on this or any other device the account signs in on.
  async function handleRestore(request, env, url) {
    const account = await currentAccount(env, request);
    if (!account) return accountGate(request, url);
    if (!env.DB) return json({ error: "storage_unavailable" }, 503);
    if (!account.email) {
      return json({ error: "no_email", restored: null, message: "This Google account has no email to match a purchase with." }, 422);
    }
    const now = new Date().toISOString();
    const { results } = await env.DB.prepare(
      `SELECT id, tier, status, provider_customer_id FROM orders
       WHERE LOWER(email) = LOWER(?) AND (account_id IS NULL OR account_id <> ?)
         AND status IN ('active', 'canceled')
         AND (current_period_end IS NULL OR current_period_end > ?)
       ORDER BY created_at DESC`
    )
      .bind(account.email, account.id, now)
      .all();
    if (!results || results.length === 0) {
      return json({ restored: null, message: "No active purchase matches the email on this Google account." }, 404);
    }
    for (const order of results) {
      await env.DB.prepare(
        "UPDATE orders SET account_id = ?, updated_at = ? WHERE id = ? AND (account_id IS NULL OR account_id <> ?)"
      )
        .bind(account.id, now, order.id, account.id)
        .run();
    }
    if (results[0].provider_customer_id) {
      await env.DB.prepare(
        "UPDATE accounts SET creem_customer_id = ? WHERE id = ? AND (creem_customer_id IS NULL OR creem_customer_id = '')"
      )
        .bind(results[0].provider_customer_id, account.id)
        .run();
    }
    return json({ restored: results[0].tier, status: results[0].status, orders: results.length });
  }

  if (path === "/api/pay/plan" && request.method === "GET") return handlePlan(request, env, url);
  if (path === "/api/pay/checkout" && (request.method === "GET" || request.method === "POST"))
    return handleCheckout(request, env, url);
  if (path === "/api/pay/portal" && request.method === "GET") return handlePortal(request, env, url);
  if (path === "/api/pay/restore" && request.method === "POST") return handleRestore(request, env, url);
  if (path === "/api/pay/return" && request.method === "GET") return handleReturn(request, env, url);
  if (path === "/api/pay/webhook" && request.method === "POST") return handleWebhook(request, env);
  return json({ error: "not_found" }, 404);
}
