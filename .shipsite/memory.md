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
- 2026-12-01 · Maker chose build: On / (and the shared wheel components): (1) Bind the fairness audit's run button as the tool's primary capability action — give it data-jtbd-action, place it in — why: QA run_9fe3e288-b47 blocked on 3 findings with one root cause: the fairness audit's run button renders secondary (no data-jtbd-action, no .capability-actions) so the platform's real-use driver cannot find the primary action and hangs 250s+ (from run_9fe3e288-b47-infra-qa)
- 2026-12-01 · 2026-12-01 · 业主最新请求 (orq_r1swogb71k) 恢复按已批准定价契约 (monetization/1.2) 卖 Plus：云同步 20 盘、收集 100 条/月、AI 灵感 50 次/月，由 Worker（backend/store.mjs 限额、backend/pay.mjs plans.plus.limits 与 offers[].ends_at=2026-12-18T23:59:59.000Z）真实执行， — why: 业主请求或q_r1swogb71k 明确要求修 monetization:entitlement-not-built：卖的权益必须建成，不许撤出卖面；QA 按契约数字核对 /api/pay/plan。 (from run_0801eb19-b63)
- 2026-11-27 · 收款平台定为 Creem：测试与正式的 API key 和 Webhook secret 均已保存（2026-11-27，状态已验证）。按 free-first 流程：先免登录免费上线；owner 接好自有域名 + 自己的 Google 登录后，由一次「开通登录和收款」改动打开登录与付费；上线时平台自动装正式密钥、价格表和付款通知。 — why: 后续开通收款、上线设置和测试购买都依赖这套密钥与顺序：不要再向 owner 要 Creem 密钥，也不要在域名接好前提前开通收款。 (from dijiang:turn_ea3a3bb3e30547db8349)
- 2026-11-27 · Keep the home page simple: the wheel tool dominates the first screen, few elements around it (owner: "头页保持简洁"). — why: Owner decision 2026-11-27; guides every later design change on / — no badge rows, stat strips or extra panels around the tool. (from run_02768bcd-542)
- 2026-11-27 · The wheel supports an optional custom title shown above the wheel, and the entry point for setting it sits in the header, not inside the tool card (owner: "可以允许用户设置一个标题显示在转轮上方，设置入口放在header里"). — why: Owner decision 2026-11-27; keeps the tool's working area uncluttered (matches P25). (from run_02768bcd-542)

## Open issues
- 2026-12-01 · QA keeps finding: real-use-run:fairness-audit: nothing came back 262.7 s after the start with its inputs, in Chromium — why: it blocked 3 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_9fe3e288-b47-infra-qa)
- 2026-12-01 · QA keeps finding: route-1:jtbd-e2e-failed:tool-spec,load,tool-spec,audit,tool-spec:wheel-spinner:sample:spin-eight:acceptance_failed:wheel-spinner:spin-eight: expect-canvas-change: the canvas did not change; preset-loade — why: it blocked 6 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 6×] (from run_0801eb19-b63-infra-qa)
- 2026-12-01 · QA keeps finding: route-9:jtbd-e2e-failed:tool-spec,load:wheel-spinner:sample:spin-eight:acceptance_failed:wheel-spinner:spin-eight: expect-canvas-change: the canvas did not change; preset-loader:sample:yes-no:acceptance — why: it blocked 5 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 6×] (from run_0801eb19-b63-infra-qa)
- 2026-11-30 · QA keeps finding: real-use-run:preset-loader: nothing came back 267.6 s after the start with its inputs ("3 entries on the wheel"), in Chromium — why: it blocked 4 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 4×] (from run_9a9333ae-814)

## Lessons
- 2026-12-01 · Every tool capability's run control must be bound as the platform's primary action: data-jtbd-action set, inside a .capability-actions container, styled primary (not .btn-secondary). The real-use driver resolves the prim — why: QA run_9fe3e288-b47: direct click on [data-audit] ran the 10,000-spin audit in ~2s, but the driver never found it as primary (btn-secondary, no data-jtbd-action, no .capability-actions). Any new or re-styled control must keep the binding. (from run_9fe3e288-b47-infra-qa)
- 2026-12-01 · Acceptance error samples read each [data-capability] panel's OWN data-state — set it to "validation_error" only while the tool shows its error (absent otherwise; any other value poisons the read) — and they bind data-too — why: The three "expected state error, observed none" sample failures (wheel-spinner/empty-list, team-generator/no-names, fairness-audit/audit-empty) came from no panel data-state plus the audit rendering before the wheel's box on /; fixed 2026-12-01 at TeamSplitter (from run_0801eb19-b63)
- 2026-11-27 · 「开发环境已实现」不等于「已上线」：免费化改动曾被记为已实现，但预览站仍服务旧构建（卖 Plus、缺版本标记），整轮 QA 据此打回。每轮收尾前必须用浏览器打开预览网址，核对版本标记与关键页面状态，再认定修复已落地。 — why: 本轮 QA 与实测都在预览上看到 Plus 定价页和结账按钮，而同期开发环境记录称已免费化；首页缺版本标记说明预览未服务本构建。 (from run_02768bcd-542-infra-qa)
- 2026-11-27 · 「首屏对比前三」解析器缺陷的真正解法：每条比较 bullet 以句号收尾后另起「（依据：…）」，条目正文中不放英文引号，依据内用中文逗号分隔编号与数字。 — why: run2 连续 3 轮被 design_contract_incomplete 误报拦下；同一内容改成句号+独立依据括号的形态后一次通过（2026-11-27 check_design）。旧记忆的「用尽检」判断被推翻，此形态即解。 (from run_4b78166e-19a)
