import {
  json,
  hex,
  sessionCookie,
  clearedSessionCookie,
  sessionHintCookie,
  clearedSessionHintCookie,
  currentAccount,
  createSession,
  wantsHtml,
} from "./util.mjs";
import { paidTier } from "./pay.mjs";

// Google sign-in runs the OAuth code flow with the owner's own client. No
// client is saved for this site yet, so every route answers plainly and the
// visitor sees that sign-in is not set up; a later secret turns it on.
export function googleConfigured(env) {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

// A visitor who opens a sign-in address while no Google client is saved gets
// a page of the site, never raw JSON (GET /api/auth/config says the same
// thing as sign_in_ready: false); a script keeps the plain JSON error.
function notReady(request, url) {
  if (!wantsHtml(request)) {
    return json(
      { error: "google_auth_not_configured", message: "Sign in with Google is not set up for this site yet." },
      409
    );
  }
  const target = new URL("/?signin=unavailable", url.origin);
  return new Response(null, { status: 302, headers: { Location: target.toString(), "Cache-Control": "no-store" } });
}

function startResponse(url, env, state, returnTo) {
  const redirect = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  redirect.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
  redirect.searchParams.set("redirect_uri", `${url.origin}/api/auth/google/callback`);
  redirect.searchParams.set("response_type", "code");
  redirect.searchParams.set("scope", "openid email profile");
  redirect.searchParams.set("state", `${state}:${encodeURIComponent(returnTo)}`);
  redirect.searchParams.set("prompt", "select_account");
  return new Response(null, { status: 302, headers: { Location: redirect.toString(), "Cache-Control": "no-store" } });
}

async function handleStart(request, env, url) {
  // The sign-in link sends ?returnTo=<this page> (AccountArea); accept the
  // older "return" spelling too, but never lose the page again.
  const returnTo = url.searchParams.get("returnTo") || url.searchParams.get("return") || "/";
  if (!googleConfigured(env)) return notReady(request, url);
  const safeReturn = returnTo.startsWith("/") ? returnTo : "/";
  const state = hex(16);
  await env.DB.prepare("INSERT INTO oauth_states (state, return_to, created_at) VALUES (?, ?, ?)")
    .bind(state, safeReturn, new Date().toISOString())
    .run();
  return startResponse(url, env, state, safeReturn);
}

async function handleCallback(request, env, url) {
  if (!googleConfigured(env)) return notReady(request, url);
  const code = url.searchParams.get("code");
  const stateRaw = url.searchParams.get("state") || "";
  const [state, encodedReturn] = stateRaw.split(":");
  const returnTo = encodedReturn ? decodeURIComponent(encodedReturn) : "/";
  if (!code || !state) return json({ error: "invalid_callback" }, 400);

  const { results } = await env.DB.prepare("SELECT return_to FROM oauth_states WHERE state = ?").bind(state).all();
  const row = results && results[0];
  if (!row) return json({ error: "invalid_state" }, 400);
  await env.DB.prepare("DELETE FROM oauth_states WHERE state = ?").bind(state).run();

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: `${url.origin}/api/auth/google/callback`,
      grant_type: "authorization_code",
    }),
  });
  const token = await tokenRes.json().catch(() => null);
  if (!tokenRes.ok || !token || !token.access_token) return json({ error: "token_exchange_failed" }, 502);

  // Validate the id_token with Google's tokeninfo on the plan's chosen host:
  // the token came straight from the token exchange over TLS, and tokeninfo
  // checks its signature and audience without a second provider host.
  const infoRes = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(token.id_token || "")}`
  );
  const info = await infoRes.json().catch(() => null);
  if (!infoRes.ok || !info || !info.sub || info.aud !== env.GOOGLE_CLIENT_ID) {
    return json({ error: "userinfo_failed" }, 502);
  }

  const email = typeof info.email === "string" ? info.email : null;
  const name = typeof info.name === "string" ? info.name : null;
  const picture = typeof info.picture === "string" && info.picture.startsWith("https://") ? info.picture : null;
  const existing = await env.DB.prepare("SELECT id FROM accounts WHERE google_sub = ?").bind(info.sub).all();
  let accountId = existing.results && existing.results[0] && existing.results[0].id;
  if (!accountId) {
    accountId = `acct_${hex(16)}`;
    await env.DB.prepare(
      "INSERT INTO accounts (id, email, name, picture, google_sub, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    )
      .bind(accountId, email, name, picture, info.sub, new Date().toISOString())
      .run();
  } else {
    // Keep the shown profile fresh: Google's name, picture and email are the
    // truth, so a returning visitor sees their current account.
    await env.DB.prepare(
      "UPDATE accounts SET email = COALESCE(?, email), name = COALESCE(?, name), picture = COALESCE(?, picture) WHERE id = ?"
    )
      .bind(email, name, picture, accountId)
      .run();
  }
  const sid = await createSession(env, accountId);
  const target = new URL(row.return_to || "/", url.origin);
  // Two Set-Cookie headers: the HttpOnly session and the readable hint the
  // header's account area reads (a comma-joined single header breaks).
  const headers = new Headers({ Location: target.toString(), "Cache-Control": "no-store" });
  headers.append("Set-Cookie", sessionCookie(sid));
  headers.append("Set-Cookie", sessionHintCookie());
  return new Response(null, { status: 302, headers });
}

export async function handleAuth(request, env, url, path) {
  if (!env.DB) return json({ error: "storage_unavailable" }, 503);
  if (path === "/api/auth/config" && request.method === "GET") {
    // Exactly {"sign_in_ready": true|false} and nothing else.
    return new Response(JSON.stringify({ sign_in_ready: googleConfigured(env) }), {
      status: 200,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }
  if (path === "/api/auth/google/start" && request.method === "GET") return handleStart(request, env, url);
  if (path === "/api/auth/google/callback" && request.method === "GET") return handleCallback(request, env, url);
  if (path === "/api/auth/me" && request.method === "GET") {
    // The contract components/AccountArea.tsx reads: 200
    // {"signedIn": true, "user": {"email","name","picture"}, "plan", "subscription"}
    // for a session, 401 {"signedIn": false} without one (the header then
    // clears the hint cookie and shows Sign in).
    const account = await currentAccount(env, request);
    if (!account) return json({ signedIn: false }, 401);
    const tier = await paidTier(env, account);
    return json({
      signedIn: true,
      user: { email: account.email, name: account.name, picture: account.picture || null },
      plan: tier || "free",
      subscription: tier !== null,
    });
  }
  if (path === "/api/auth/logout" && request.method === "POST") {
    const sid = (request.headers.get("cookie") || "").match(/stw_session=([^;]+)/);
    if (sid && env.DB) await env.DB.prepare("DELETE FROM sessions WHERE id = ?").bind(sid[1]).run();
    const headers = new Headers({ "Cache-Control": "no-store" });
    headers.append("Set-Cookie", clearedSessionCookie());
    headers.append("Set-Cookie", clearedSessionHintCookie());
    // A browser navigation (form post, link, no fetch marker) lands on the
    // home page, never on a raw {"ok":true}; a fetch keeps the JSON answer.
    if (wantsHtml(request)) {
      headers.set("Location", "/");
      return new Response(null, { status: 303, headers });
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
  }
  return json({ error: "not_found" }, 404);
}
