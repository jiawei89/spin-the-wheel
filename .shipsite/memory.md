# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-12-01 · Maker chose build: On / and the four preset pages (/wheels/yes-no/, /wheels/numbers-1-10/, /wheels/custom-range/, /wheels/dice-1-6/) each tool exposes exactly ONE visible start co — why: QA run_9632216b-3b2 blocked on 6 findings, all page-code: five routes report 2 visible data-jtbd-action start buttons in one tool — a direct side effect of the 2026-12-01 repair that bound capability run controls as platform primaries (memo (from run_9632216b-3b2-infra-qa)
- 2026-12-01 · Maker chose build: On / (and the shared wheel components): (1) Bind the fairness audit's run button as the tool's primary capability action — give it data-jtbd-action, place it in — why: QA run_9fe3e288-b47 blocked on 3 findings with one root cause: the fairness audit's run button renders secondary (no data-jtbd-action, no .capability-actions) so the platform's real-use driver cannot find the primary action and hangs 250s+ (from run_9fe3e288-b47-infra-qa)
- 2026-12-01 · 2026-12-01 · 业主最新请求 (orq_r1swogb71k) 恢复按已批准定价契约 (monetization/1.2) 卖 Plus：云同步 20 盘、收集 100 条/月、AI 灵感 50 次/月，由 Worker（backend/store.mjs 限额、backend/pay.mjs plans.plus.limits 与 offers[].ends_at=2026-12-18T23:59:59.000Z）真实执行， — why: 业主请求或q_r1swogb71k 明确要求修 monetization:entitlement-not-built：卖的权益必须建成，不许撤出卖面；QA 按契约数字核对 /api/pay/plan。 (from run_0801eb19-b63)
- 2026-11-27 · 收款平台定为 Creem：测试与正式的 API key 和 Webhook secret 均已保存（2026-11-27，状态已验证）。按 free-first 流程：先免登录免费上线；owner 接好自有域名 + 自己的 Google 登录后，由一次「开通登录和收款」改动打开登录与付费；上线时平台自动装正式密钥、价格表和付款通知。 — why: 后续开通收款、上线设置和测试购买都依赖这套密钥与顺序：不要再向 owner 要 Creem 密钥，也不要在域名接好前提前开通收款。 (from dijiang:turn_ea3a3bb3e30547db8349)
- 2026-11-27 · Keep the home page simple: the wheel tool dominates the first screen, few elements around it (owner: "头页保持简洁"). — why: Owner decision 2026-11-27; guides every later design change on / — no badge rows, stat strips or extra panels around the tool. (from run_02768bcd-542)
- 2026-11-27 · The wheel supports an optional custom title shown above the wheel, and the entry point for setting it sits in the header, not inside the tool card (owner: "可以允许用户设置一个标题显示在转轮上方，设置入口放在header里"). — why: Owner decision 2026-11-27; keeps the tool's working area uncluttered (matches P25). (from run_02768bcd-542)

## Open issues
- 2026-12-06 · www.spinthewheel.date intermittently serves a stale cached "Page not found" at some Cloudflare colos — a leftover of an earlier broken production deploy. Site config is correct (wrangler.toml custom domains for apex and  — why: QA's owner-request replay failed twice with h1 "Page not found" while curl and a fresh browser from the runner served "Spin the Wheel"; downloading the live worker (e0a7ae5f) showed it predates the www redirect. It clears on the next production deploy (ships t (from run_5ac57eff-552)
- 2026-12-01 · Open content-layer work from run_be749d01's quality ruler, answered not fixed: FAQPage JSON-LD missing on / (machinery already exists — PageRenderer.tsx:302, PricingPage.tsx:128 has the pattern); visible last-updated (ti — why: Build check passed on the repair (9f776ec) with these keys answered in self_review; the next content round should fix them at the root rather than re-derive them. (from run_be749d01-0fc)

## Lessons
- 2026-12-06 · Domain: spinthewheel.date AND www.spinthewheel.date are both recorded as custom_domain routes in wrangler.toml [env.production] — keep both when touching wrangler.toml; a fresh-page check of https://www.spinthewheel.date — why: orq_r1y6kq11am (domain works with and without www over HTTPS) was once marked not met because a QA replay hit a stale "Page not found" on www while fresh checks served the right h1 on both hosts; always re-verify with a cache-busted request before treating a w (from run_5ac57eff-552)
- 2026-12-01 · One visible platform primary (data-jtbd-action + .capability-actions) per tool page: when a capability renders embedded in another tool's route (FairnessAudit inside the wheel card on / and the /wheels/* presets), that r — why: QA run_9632216b-3b2 blocked tool-duplicate-controls on 5 routes: the 2026-12-01 repair that bound capability run controls as primaries (mnzik7) was applied to two controls per tool. /randomness/ (the audit's own route) keeps the full primary binding. (from run_be749d01-0fc)
- 2026-12-01 · One action, one control: each tool exposes exactly ONE visible control carrying data-jtbd-action for its primary action, inside .capability-actions with primary styling. When binding a new capability as platform primary, — why: QA run_9632216b-3b2: the real-use driver requires a primary binding (mnzik7), but a tool with two visible data-jtbd-action controls fails the duplicate-controls check. Apply the binding to the one control beside what it affects; any second control that is genu (from run_9632216b-3b2-infra-qa)
- 2026-12-01 · Every tool capability's run control must be bound as the platform's primary action: data-jtbd-action set, inside a .capability-actions container, styled primary (not .btn-secondary). The real-use driver resolves the prim — why: QA run_9fe3e288-b47: direct click on [data-audit] ran the 10,000-spin audit in ~2s, but the driver never found it as primary (btn-secondary, no data-jtbd-action, no .capability-actions). Any new or re-styled control must keep the binding. (from run_9fe3e288-b47-infra-qa)
- 2026-12-01 · Acceptance error samples read each [data-capability] panel's OWN data-state — set it to "validation_error" only while the tool shows its error (absent otherwise; any other value poisons the read) — and they bind data-too — why: The three "expected state error, observed none" sample failures (wheel-spinner/empty-list, team-generator/no-names, fairness-audit/audit-empty) came from no panel data-state plus the audit rendering before the wheel's box on /; fixed 2026-12-01 at TeamSplitter (from run_0801eb19-b63)
- 2026-11-27 · 「开发环境已实现」不等于「已上线」：免费化改动曾被记为已实现，但预览站仍服务旧构建（卖 Plus、缺版本标记），整轮 QA 据此打回。每轮收尾前必须用浏览器打开预览网址，核对版本标记与关键页面状态，再认定修复已落地。 — why: 本轮 QA 与实测都在预览上看到 Plus 定价页和结账按钮，而同期开发环境记录称已免费化；首页缺版本标记说明预览未服务本构建。 (from run_02768bcd-542-infra-qa)
- 2026-11-27 · 「首屏对比前三」解析器缺陷的真正解法：每条比较 bullet 以句号收尾后另起「（依据：…）」，条目正文中不放英文引号，依据内用中文逗号分隔编号与数字。 — why: run2 连续 3 轮被 design_contract_incomplete 误报拦下；同一内容改成句号+独立依据括号的形态后一次通过（2026-11-27 check_design）。旧记忆的「用尽检」判断被推翻，此形态即解。 (from run_4b78166e-19a)
