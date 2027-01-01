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
_(none yet)_

## Open issues
- 2026-12-30 · Contact storage still blocked: `wrangler d1 create hubspot-pricing-calculator-db` still fails with "maximum number of D1 databases for your account"; the owner's Cloudflare account is at its D1 cap and every existing dat — why: Re-verified 2026-12-30: d1 create errors server-side, and no database is this site's, so none can be deleted or bound; only the owner can upgrade the plan (raises the D1 limit) or delete one of their own other-site databases. (from run_c6f65d39-991)
- 2026-12-29 · Contact messages are not stored: the preview Worker has no DB binding because the site has no D1 database; wrangler d1 create fails with "maximum number of D1 databases for your account" (owner account limit reached on 2 — why: No database for this site exists and none can be created until the owner raises the limit or frees one; never bind another site's database. (from run_be13913d-606)

## Lessons
- 2026-12-30 · 不能在 wrangler.toml 里为 DB 绑定填一个不存在的 database_id：wrangler deploy 会对 D1 绑定做远端校验，假 id 会让每次部署都失败。先建库，再加绑定。 — why: 本次修复要求把 [env.preview]/[env.production] 的 D1 绑定写进 wrangler.toml，但 d1 create 仍报 "maximum number of D1 databases"（账号上限），d1 info 确认 hubspot-pricing-calculator-db 不存在；占位 id 只会把部署搞挂。 (from run_182558a9-06e)
- 2026-12-29 · 首页首屏未做过像素渲染：本阶段站长 Cloudflare 浏览器额度用完，render_draft 跑不了；首屏落位（1440×900 与 390 宽）和蓝底上的文字对比度都只在源码层面核过。 — why: 下一轮额度恢复后，应先渲染一次首页，对照 use-bankrate-mortgage 检查工具是否占首屏 35% 以上、结果井是否在主按钮视野内，再交给构建。 (from run_f2e54d0f-cde-design)
