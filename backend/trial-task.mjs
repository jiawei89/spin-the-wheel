// Server-only trial_task settlement (measurement repair, 2026-12-08).
//
// One row per logical server job, written to the existing shipsite_events
// table from inside the job's own route handler. The browser can never write
// this name: /api/_site/events refuses it (backend/events.mjs WORKER_ONLY),
// so a trial_task row only ever comes from this module.
//
// What a logical job is on this site: the only work the server runs, meters
// and has a cost basis for is the Plus AI entry-ideas generation
// (backend/store.mjs aiIdeas). The free tier's work — building and spinning
// the wheel, drawing results — runs on the visitor's device, so it produces
// no trial_task row at all (it keeps its existing client-side completion
// reporting; device work never settles here without reliable server
// evidence). Cloud-saves and collects are storage allowances, not
// deliveries, and stay unmeasured.
//
// Fields (unknowns are null, never inferred from lane, page claims, price or
// the visitor's current plan):
// - access: "paid" | "free", read from the entitlement the job actually
//   reserved (paidTier, incl. any pack tier — here plus and plus-annual).
//   A free account never reserves this job, so it settles no row.
// - outcome: "ok" only when the delivery was usable (ideas parsed), else
//   "error" (provider refusal, network failure, unusable body).
// - cost_micros: actual total USD millionths incl. retries. null here: the
//   job runs on the owner's own LLM key and the response carries no USD
//   cost, so there is no trustworthy cost basis — reported as a gap rather
//   than invented from token counts and a guessed price.
// - allowance_free_limit: the free tier's per-30-day limit for this
//   capability, read from tierLimits(null) (backend/pay.mjs), never a
//   literal.
// - hit_limit: 1 on the one successful job that reaches the account's own
//   allowance, else 0; later requests are refused before any job runs, so
//   it fires once per account per month.
// - covered_from: the ISO moment measurement is continuously complete under
//   this policy — this repair's day. Earlier days were unmeasured and are
//   never claimed.
//
// Exclusions (server evidence only): the owner's own account
// (env.OWNER_EMAIL when the owner has set it), QA probes and visits
// (x-shipsite-qa-visit — the one reliable server-side marker of an automated
// visit), and any run with measurement opted out
// (env.TRIAL_TASK_MEASUREMENT === "off"). No personal data is recorded:
// props carry ids, numbers and this policy's date only.
//
// Idempotent: the row id is evs_ + the first 16 lowercase hex chars of the
// SHA-256 of the UTF-8 JSON array ["trial_task", projectId, stableJobId],
// so INSERT OR IGNORE makes a replay of the same logical job a no-op. The
// stable job id derives from the server's own state — account, month and
// metered attempt slot — never from anything the browser sends.

const COVERED_FROM = "2026-12-08T00:00:00.000Z";

async function eventIdFor(projectId, stableJobId) {
  const input = JSON.stringify(["trial_task", projectId, stableJobId]);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  const head = [...new Uint8Array(digest).slice(0, 8)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `evs_${head}`;
}

// The account appears in the stable job id only as a deterministic hash, so
// no identifier that points back to a person lands in the event's props.
async function accountKey(accountId) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`trial-task-account:${accountId}`));
  return [...new Uint8Array(digest).slice(0, 8)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// The metered attempt slot: past successful generations (already counted in
// `used`) plus past failed attempts (recorded as trial_task error rows), so
// a failed attempt and the later successful retry settle as two distinct
// jobs instead of colliding on one id.
export async function trialTaskSlot(env, capability, accountId, month, used) {
  const pattern = `%${capability}:${await accountKey(accountId)}:${month}:%`;
  const { results } = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM shipsite_events WHERE name = 'trial_task' AND props LIKE ? AND props LIKE '%\"outcome\":\"error\"%'"
  )
    .bind(pattern)
    .all();
  const priorErrors = results && results[0] ? results[0].n : 0;
  return used + priorErrors + 1;
}

export async function settleTrialTask(env, request, job) {
  try {
    if (!env.DB) return null;
    const projectId = env.SHIPSITE_PROJECT_ID;
    if (!projectId) return null;
    if (env.TRIAL_TASK_MEASUREMENT === "off") return null;
    if (request && request.headers && request.headers.get("x-shipsite-qa-visit")) return null;
    if (
      env.OWNER_EMAIL &&
      job.account &&
      job.account.email &&
      job.account.email === env.OWNER_EMAIL
    ) {
      return null;
    }
    const stableJobId = `${job.capability}:${await accountKey(job.account.id)}:${job.month}:${job.slot}`;
    const id = await eventIdFor(projectId, stableJobId);
    await env.DB.prepare(
      "INSERT OR IGNORE INTO shipsite_events (id, name, path, props, occurred_at) VALUES (?, ?, ?, ?, ?)"
    )
      .bind(
        id,
        "trial_task",
        job.path || "/api/ai/ideas",
        JSON.stringify({
          job_id: stableJobId,
          access: job.access,
          outcome: job.outcome,
          cost_micros: job.costMicros === undefined ? null : job.costMicros,
          allowance_free_limit:
            job.allowanceFreeLimit === undefined ? null : job.allowanceFreeLimit,
          hit_limit: job.hitLimit ? 1 : 0,
          covered_from: COVERED_FROM,
        }),
        new Date().toISOString()
      )
      .run();
    return id;
  } catch (e) {
    // Settlement is measurement, not the job: never break the job's answer.
    if (process.env.TRIAL_TASK_DEBUG) console.error("SETTLE_ERR:", e && (e.stack || e.message || e));
    return null;
  }
}
