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
- 2026-12-01 · 2026-12-01 · 业主最新请求 (orq_r1swogb71k) 恢复按已批准定价契约 (monetization/1.2) 卖 Plus：云同步 20 盘、收集 100 条/月、AI 灵感 50 次/月，由 Worker（backend/store.mjs 限额、backend/pay.mjs plans.plus.limits 与 offers[].ends_at=2026-12-18T23:59:59.000Z）真实执行， — why: 业主请求或q_r1swogb71k 明确要求修 monetization:entitlement-not-built：卖的权益必须建成，不许撤出卖面；QA 按契约数字核对 /api/pay/plan。 (from run_0801eb19-b63)
- 2026-11-27 · Maker chose reprice: 阶梯收缩为全站免费（业主 2026-11-27 决定「定价方案不需要做吧。」）：只保留 Free $0 一档——转盘、预设、分组工具、10,000 次审计、保存/导出/分享全部免费、无配额、无登录。对标品类唯一收费者 Picker Wheel Personalized $5/月 与 Wheel of Names、spi — why: 业主已于 2026-11-27 决定本站完全免费且不再开收款（「定价方案不需要做吧。」），但已批准的定价契约、验收标准与建成的站点仍在卖 Plus：预览 /pricing/ 渲染 Free/Plus/Plus yearly 三卡（$5、首月 $2.99、$48/年）和两个结账链接，点开是 403 sales_paused 的原始报错；契约承诺的五项 Plus 权益（云同步 20 盘、收集 100 条/月、AI 灵感 50 次/月等）Worker 既不执行也不列出；未登录访客点 (from run_02768bcd-542-infra-qa)
- 2026-11-27 · 全站免费是定价契约的决定（业主 2026-11-27：「定价方案不需要做吧。」）：只保留免费一档，转盘、预设、分组、万次审计、保存/导出/分享全部免费、无配额、无登录；不卖 Plus 月付/年付、不做首购价；云同步、结果收集、AI 灵感等付费权益从契约与所有页面文案中撤除；任何页面不出现购买按钮或付费话术；结账与门户路由保持停用（对页面自身的请求回 JSON，浏览器访问转到说明页）；等业主接好 Google 登录后，由一次「开通登录和收 — why: 业主明确决定全站免费；QA 证实预览站仍在卖 Plus，而五项付费权益没有真实功能、收款停用，付费承诺零兑现属于「说的和做的不一致」缺陷，唯一修法是把付费档撤出定价契约与定价页。 (from run_02768bcd-542-infra-qa)
- 2026-11-27 · 收款平台定为 Creem：测试与正式的 API key 和 Webhook secret 均已保存（2026-11-27，状态已验证）。按 free-first 流程：先免登录免费上线；owner 接好自有域名 + 自己的 Google 登录后，由一次「开通登录和收款」改动打开登录与付费；上线时平台自动装正式密钥、价格表和付款通知。 — why: 后续开通收款、上线设置和测试购买都依赖这套密钥与顺序：不要再向 owner 要 Creem 密钥，也不要在域名接好前提前开通收款。 (from dijiang:turn_ea3a3bb3e30547db8349)
- 2026-11-27 · Keep the home page simple: the wheel tool dominates the first screen, few elements around it (owner: "头页保持简洁"). — why: Owner decision 2026-11-27; guides every later design change on / — no badge rows, stat strips or extra panels around the tool. (from run_02768bcd-542)
- 2026-11-27 · The wheel supports an optional custom title shown above the wheel, and the entry point for setting it sits in the header, not inside the tool card (owner: "可以允许用户设置一个标题显示在转轮上方，设置入口放在header里"). — why: Owner decision 2026-11-27; keeps the tool's working area uncluttered (matches P25). (from run_02768bcd-542)

## Open issues
- 2026-12-01 · QA keeps finding: route-1:jtbd-e2e-failed:tool-spec,load,tool-spec,audit,tool-spec:wheel-spinner:sample:spin-eight:acceptance_failed:wheel-spinner:spin-eight: expect-canvas-change: the canvas did not change; preset-loade — why: it blocked 6 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 6×] (from run_0801eb19-b63-infra-qa)
- 2026-12-01 · QA keeps finding: route-9:jtbd-e2e-failed:tool-spec,load:wheel-spinner:sample:spin-eight:acceptance_failed:wheel-spinner:spin-eight: expect-canvas-change: the canvas did not change; preset-loader:sample:yes-no:acceptance — why: it blocked 5 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 6×] (from run_0801eb19-b63-infra-qa)
- 2026-12-01 · QA keeps finding: real-use-run:fairness-audit: nothing came back 262.7 s after the start with its inputs, in Chromium — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_0801eb19-b63-infra-qa)
- 2026-12-01 · QA keeps finding: monetization:entitlement-not-built:plus:cloud-wheels — the pricing sells Plus (plus) "cloud_wheels: 20", and GET /api/pay/plan lists plans free but not plus. Build it for the plans that sell it: the Wor — why: it blocked 5 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 5×] (from run_2a2b29cc-8ff-infra-qa)
- 2026-12-01 · QA keeps finding: monetization:entitlement-not-built:plus:collected-results-per-month — the pricing sells Plus (plus) "collected_results_per_month: 100", and GET /api/pay/plan lists plans free but not plus. Build it for  — why: it blocked 5 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 5×] (from run_2a2b29cc-8ff-infra-qa)
- 2026-11-30 · QA keeps finding: real-use-run:preset-loader: nothing came back 267.6 s after the start with its inputs ("3 entries on the wheel"), in Chromium — why: it blocked 4 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 4×] (from run_9a9333ae-814)

## Lessons
- 2026-12-01 · Acceptance error samples read each [data-capability] panel's OWN data-state — set it to "validation_error" only while the tool shows its error (absent otherwise; any other value poisons the read) — and they bind data-too — why: The three "expected state error, observed none" sample failures (wheel-spinner/empty-list, team-generator/no-names, fairness-audit/audit-empty) came from no panel data-state plus the audit rendering before the wheel's box on /; fixed 2026-12-01 at TeamSplitter (from run_0801eb19-b63)
- 2026-11-27 · 「开发环境已实现」不等于「已上线」：免费化改动曾被记为已实现，但预览站仍服务旧构建（卖 Plus、缺版本标记），整轮 QA 据此打回。每轮收尾前必须用浏览器打开预览网址，核对版本标记与关键页面状态，再认定修复已落地。 — why: 本轮 QA 与实测都在预览上看到 Plus 定价页和结账按钮，而同期开发环境记录称已免费化；首页缺版本标记说明预览未服务本构建。 (from run_02768bcd-542-infra-qa)
- 2026-11-27 · 「首屏对比前三」解析器缺陷的真正解法：每条比较 bullet 以句号收尾后另起「（依据：…）」，条目正文中不放英文引号，依据内用中文逗号分隔编号与数字。 — why: run2 连续 3 轮被 design_contract_incomplete 误报拦下；同一内容改成句号+独立依据括号的形态后一次通过（2026-11-27 check_design）。旧记忆的「用尽检」判断被推翻，此形态即解。 (from run_4b78166e-19a)
