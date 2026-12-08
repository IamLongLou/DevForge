# PLAN: Multi-AI Chat Desktop

> Status: **maintenance baseline with owner-approved 12-provider selection amendment**
> Date: 2026-09-19
> Stable maintenance baseline: `v1.8.9`; feature development remains frozen after the final compatibility, Brainstorm, lifecycle, and provider-status hardening. Contract: `docs/SPEC.md`. Decisions: `docs/ARCHITECTURE.md`.
> Working model: the web-session desktop edition remains zero-key and locally isolated. The code-defined catalog now has twelve providers; users may enable any subset of at least two and select one enabled standby. Meta AI is enabled by default, Claude is the default standby, and every workflow uses the user's selected enabled non-standby connections. The source-distribution work formalizes the local source launch workflow as a tested Agent-Ready Source Release; it does not add an embedded agent runtime or require an agent-specific launcher.

## Final scope

| Area | Decision |
|---|---|
| Core product | Twelve code-defined provider choices; users enable a subset (minimum two), with one enabled standby and all other enabled providers active. Meta AI is enabled by default, Claude is the default standby, and every workflow uses the user's selected active targets. Five workflow modes remain shipped. |
| Snapshot / replay / checkpoints | Keep the shipped implementation for compatibility. No new schema, comparison UI, sharing format, or reproducibility roadmap. |
| Branding | Light and Dark themes, bundled provider marks, and the supplied dragon app icon; the commemorative edition is no longer shipped. |
| Final hardening | Correct runtime version provenance, session-safe Markdown export metadata, a main-webview-only Tauri capability, production CSP, non-expanding remote adapter URL scopes, security/compatibility templates, the versioned Agent-Ready Source Release contract, challenge-passive provider/Cloudflare WebView startup, Grok History isolation, Claude login detection, response-language routing, activity-aware long-response timeouts with an absolute safety cap, a Brainstorm graph with 12 rounds for every selected AI, and provider selection with Meta-default/Claude-standby settings. Shipped workflow sequences remain fixed, but their provider participants follow the user's selection. |
| Agent source lane | ✅ Strict manifest/schema, deterministic doctor/audit/launch/status/stop commands, app-level READY evidence, identity-safe stop, local receipts, dry-run, and cross-platform contract tests. Agents with terminal access can use the platform-neutral commands directly; no provider-specific launcher is required. No host-tool installer or automatic rollback. |
| Maintenance | Fix provider DOM adapters and compatibility, response-language routing regressions, security issues, data-loss bugs, dependency/build failures, and release blockers. The seven newly bundled adapters are initial selector sets and require live smoke before compatibility can be claimed. |
| Owner-approved release amendment (2026-12-05) | Tauri Updater for installed Windows NSIS, macOS DMG, and Linux AppImage builds; startup check, bilingual install-now/later prompt, signed updater artifacts and GitHub `latest.json`. Portable Windows builds remain manual-update only. |
| Closed work | A thirteenth provider, workflow-pack marketplace, graph editor, dynamic preset promotion, additional snapshot work, Developer ID/notarization program, Docker source lane, host package manager, and an embedded terminal-agent runtime. Ad-hoc macOS bundle signing remains a release-integrity requirement. |
| Separate future product | Any terminal/SDK multi-agent OS belongs in another repository and does not reopen this edition. |

There are no active N-series milestones. References to N0-N9 below or in historical study material describe the design process only; they are not commitments.

## Optional Meta AI amendment (bounded release scope)

This section records the historical Meta standby amendment and is superseded by the current provider-selection amendment below.

This amendment may ship before live guest-access behavior is exhaustively characterized. It does not claim that Meta always permits anonymous use; it treats an enabled composer as usable and an inert/login-gated composer as logged out, then relies on a manual smoke test for the current region/account state.

**Deliverables**

- Five code-defined provider choices, with exactly four active and one standby; `meta` is standby by default.
- Settings can exchange Meta AI with one original provider without deleting either local profile. Standby webviews are closed and denied by the host until activated.
- Free targets, role assignments, preset readiness, snapshot replay, and restored settings repair themselves to the active four-provider lineup; no workflow silently grows a fifth seat.
- Bundled, schema-valid `adapters/meta.json` plus bounded Meta navigation/SSO scopes.
- When Meta needs login, the Focus pane points to email/mobile login if offered and explains that Facebook/Instagram sign-in is not embedded. The guidance does not gate a usable guest composer or promise an email/mobile option.
- Event log, provider filter, and debug bundle recognize `meta` as **Meta AI**, including provider error/status and adapter-version events, without storing prompt or response bodies.

**Acceptance**

- `pnpm verify` and the relevant Rust tests pass.
- Automated tests cover default Meta standby, every possible standby swap, host-side standby denial, workflow/replay repair, Meta adapter behavior, and Meta-aware diagnostics.
- Manual: activate Meta AI, confirm current guest or login-gated state is reported honestly, send/receive when the composer is usable, force one provider error and confirm it is filterable/exportable as Meta AI, restart, and confirm the selected standby plus all profile sessions persist.
- Release notes call Meta AI experimental and state both invariants: the original four remain default and exactly four providers are active at a time.

**Overnight no-login QC, 2026-09-20 ([PR #96](https://github.com/TED-H-com/multi-ai-chat-desktop/pull/96)):** default Meta standby, exactly four active providers, standby swap/restore, and the login-guidance tip passed. Meta-only event filtering and sanitized log copy passed; provider status cards remain unfiltered. Meta remains experimental: authenticated login and end-to-end send/receive, completion, stop, new-session, and workflow/debate smoke remain pending. These passes do not establish authenticated Meta compatibility.

## Current provider-selection amendment (owner-approved, 2026-12-02)

**Deliverables**

- Keep twelve provider IDs code-defined across shared types/constants, adapters, native URL guards, provider state, settings, and UI.
- Enable Meta AI by default and select Claude as the default standby. Settings checkboxes can enable/disable any catalog service; at least two remain enabled and exactly one enabled service is standby.
- Make newly enabled services join the selectable target set by default, while preserving user target choices across workflows. Debate, Consult, and Coding use selected AIs in their core roles and add every remaining selected AI as an independent contributor; Roundtable and Brainstorm give every selected AI a turn in every round.
- Migrate the former Meta-standby settings safely; close WebViews for disabled and standby services, and reject native commands that target disabled services.
- Bundle DeepSeek, Qwen, Microsoft Copilot, Kimi, Perplexity, Google AI Studio, and Gemini Notebook (formerly NotebookLM) selectors within their declared HTTPS scopes. These adapters are **experimental and not live-smoke-verified**.

**Acceptance**

- Frontend tests cover enabled-provider normalization, target reconciliation, settings persistence, standby/disabled provider guards, dynamic participant assignment in every workflow, and graph validity for different selection sizes.
- Rust tests validate all twelve bundled adapters and URL hosts, the default Meta/Claude lineup, legacy settings migration, and native denial for disabled services.
- Manual provider checks remain required for login, prompt insertion, auto-send, completion capture, cancellation, and new-session reset. Gemini Notebook (formerly NotebookLM) requires a populated notebook; absence of a composer is not an adapter failure.

## Milestone map (risk-first ordering)

```
M0 scaffold ──► M1 bridge spike ──► M2 providers+adapters ──► M3 workflows ──► M4 UI ──► M5 hot-update ──► M6 release
   (blocked on VS Build Tools install)     ▲ highest technical risk lives in M1; fail fast
```

---

## Historical implementation map

The M-series below is retained as an engineering record. Acceptance language that mentions future updater, signing, marketplace, graph-editor, or snapshot expansion is superseded by the final-scope table above.

---

## M0: Repo scaffold (S)

**Deliverables**
- pnpm + Vite + React 18 + TS + Tailwind app in `src/`; `src-tauri/` via `tauri init`, cargo `unstable` feature, pinned Tauri minor.
- `shared/types.ts` + `shared/constants.ts` ported from original (MIT header preserved).
- `src/host/` host-api proxy skeleton (every namespace present, unimplemented throws loudly; BAT pattern).
- `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`, `LICENSE` (MIT), `.github/workflows/ci.yml` (tsc + eslint + vitest + cargo clippy + adapter schema check + **SPEC §5.1 seed-diff script**).
- `adapters/schema.json` (named strategies, stopButtonSelectors, thinkingDetectors object form; SPEC §5) + 4 seed adapter JSONs **exactly matching SPEC §5.1** (selectors copied verbatim from `refs/multi-ai-chat/src/content/<provider>.ts`).
- `shared/constants.ts` includes SSO allowlist (SPEC §6.3) + sentinel segment size constant (SPEC §7.3).

**Acceptance**
- `pnpm tauri:dev` opens a window rendering the control pane shell (empty panes ok) with a separate DEV identity and updater disabled.
- `pnpm verify` (tsc + lint + vitest) and `cargo clippy` pass. CI green on push.

**Prereq**: VS Build Tools C++ (user must approve UAC install, currently pending).

## M1: Bridge spike ⚠ risk gate (M)

**Goal**: prove D3 transport on real WebView2 before building anything on it.

**Deliverables**
- `webviews.rs`: async `provider_open` (chatgpt only), data_directory profile, bootstrap injection.
- `injected/bootstrap.ts` + build step (esbuild → IIFE string embedded via `include_str!`): subframe guard, bootId, U+200B title codec, ack handler (SPEC §7.0/§7.2/§8.1).
- `bridge.rs`: title codec ingestion (lastSeq dedup per bootId) + sentinel interception (`mid`/`segIdx`/`segTotal`/`len` reassembly, 30s drop, 10MB cap, ack eval) + `provider_eval` dispatch; dumb bus → `bridge://msg` (SPEC §7.3/§7.4).
- Echo harness in control pane dev panel: eval a ping into the page; page answers via title (small) and sentinel nav (multi-segment bulk at 8KB/seg).
- Probe: does child `Webview` expose `eval_with_callback`? Record verdict in `plans/m1-bridge-findings.md`.

**Acceptance (all measured, written to plans/m1-bridge-findings.md)**
- Round-trip ping < 200ms; 192KB payload reassembles at 8KB/seg incl. out-of-order + duplicate-segment injection tests; measured max reliable sentinel URL size recorded (may raise the constant); ack flow verified (blocked second bulk until ack; retry-once on 5s timeout).
- Title: restored ≤ 50ms; seq replay dropped; emit survives page-driven title churn (retry-once verified); bootId rotation invalidates buffers.
- Page survives 100 sentinel navs with no history/beforeunload/SPA-router side effects; bootstrap re-arms with fresh bootId after hard reload; engine re-push on `dom:'unknown'` (SPEC §8.1 step 7) ≤ 2s.
- **Gate decision recorded**: exactly ONE bulk transport chosen (sentinel vs eval_with_callback pull) and SPEC §7.3 amended; worst case (both unusable) escalates scoped remote IPC design to orchestrator sign-off before M2.

## M2: Providers + adapters + engine (L)

**Deliverables**
- `injected/engine.ts`: full base.ts port (transport-shimmed) + **named input strategies** `default`/`prosemirror-paste`/`quill-angular` ported verbatim (SPEC §8.2) + error-as-DONE (§8.3).
- `adapters.rs`: load bundled adapters, validate, select per provider; boot lifecycle per SPEC §8.1 (HELLO/bootId → engine eval → ADAPTER_UPDATE → CHECK_STATUS, debounced re-push).
- All 4 providers open/close/show/hide/bounds (lazy creation + placeholder panes); navigation policy table (§6.3); per-provider profiles; ProviderState tri-state + staleness watchdog (§9.1); ConnectionBar 4-state chips (§10); OPEN_LOGIN per-provider table (§10.1).
- Send path: control pane input → SEND_MESSAGE → strategy injection → send; receive path: chunks/done → ChatArea streaming bubbles; DONE authority = §7.3-pulled bulk DONE only (§7.5; M1 gate selected `eval_with_callback` pull: includes outbox/peek/ack in bootstrap, pull loop in control pane, and sentinel ingest removal).

**Acceptance**
- Manual: log into all 4 providers → restart app → still logged in.
- Send "hello" to all sendable providers; streamed responses render per provider; RESPONSE_DONE marks bubbles final.
- Kill a provider's selectors (edit adapter to garbage) → broken-adapter banner appears, others unaffected.
- Gemini login attempt documented (expected blocked; banner + system-browser guidance shown).

## M3: Workflow engine (M)

**Deliverables**
- `src/workflow/`: sendAndWait + 5 mode handlers ported; **waitForResponse registry lives here, not Rust** (SPEC §7.4); golden vitest suite reproduces original ordering (incl. coding 8-step, roundtable 5×4 history, ROLE_ASSIGNMENT consumption order, error-as-DONE unblocking, free-mode default-targets parity); serial preflight dialog (§9.2); step timeout UI (countdown, retry, skip with `"(no response — skipped)"` substitution); CANCEL_WORKFLOW abort flag + best-effort `stopButtonSelectors` click; `targets` chips for free mode.

**Acceptance**
- Golden tests pass with mocked host (incl. preflight block + skip-substitution cases).
- Live debate mode across ≥2 logged-in providers completes; starting debate with an unavailable role provider is blocked with reassignment offer; cancel mid-run stops cleanly (stop-click observed best-effort); a timed-out step offers retry/skip and workflow continues.

## M4: Control pane UX (M)

**Deliverables**
- Dock layout grid (left/center/right), draggable column widths, pane slot assignment, hidden-pane liveness; pane chrome (show/hide/reload/login/report); overlay guard (modals hide overlapping webviews); degraded-state banners; export .md; HackMD publish (Rust command); SettingsModal (token, adapter channel, layout).

**Acceptance**
- Resize/show/hide keeps webview geometry glued to slots (no drift at 125%/150% DPI zoom).
- Modal open ⇒ webviews hidden ⇒ restore on close. Export + publish work.

## M5: Adapter hot-update + report (S/M)

**Deliverables**
- reqwest fetch loop (startup + 6h), validation, last-known-good cache, ADAPTER_UPDATE push, downgrade toast; REPORT_BROKEN: DOM digest (≤10KB, selectors miss context), user preview + confirm → prefilled GitHub issue URL via opener.

**Acceptance**
- Point base URL at a test branch with changed adapterVersion → app picks it up without restart. Corrupt remote JSON → cache retained + warning. Report flow opens a correct prefilled issue.

## M6: Packaging + release (M)

**Deliverables**
- `tauri.conf.json` finalized (identifier, NSIS, downloadBootstrapper, updater artifacts, minisign pubkey); `release.yml` (tag → verify → build → GitHub Release + latest.json; portable zip job + PORTABLE marker disables updater); README (install, SmartScreen note, portable caveats), CONTRIBUTING (adapter PR SOP); v0.1.0 tag → first Release.

**Acceptance**
- Fresh Windows VM (or clean profile): installer installs + runs; portable zip runs; updater detects a staged v0.1.1; adapter-only PR triggers schema CI only.

---

## Working agreements (all milestones)

1. **Dispatch**: one codex /goal per milestone with SPEC §refs + acceptance list inline; large milestones (M2) may split into 2 dispatches (engine port / webview mgmt).
2. **Safety**: commit before every dispatch; codex is unsandboxed; review `git diff --stat` first, then full diff of key files; never let codex touch `refs/`, `docs/ARCHITECTURE.md`, or `docs/SPEC.md` except for an explicit owner-approved contract amendment such as v2.2.8.
3. **Review chain**: codex implements → Claude reviews diff vs acceptance → grok reviews on M1/M2/M3 exits (protocol + engine are the risk areas) → Claude final gate → commit + `plans/<milestone>-log.md` entry.
4. **Blocked?** codex writes findings to `plans/` and stops rather than improvising around SPEC.
5. Effort key: S ≈ half day, M ≈ 1-2 days, L ≈ 3+ days (agent-days, parallelizable inside milestone).
