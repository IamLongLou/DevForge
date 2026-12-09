# Headless QA for MultiAIChat DEV Implementation Plan

> **For agentic workers:** Use `executing-plans` for inline work. Use `subagent-driven-development` only when real subagent dispatch is available and the user chooses it. Do not assume a slash command; follow the matching `SKILL.md`. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make DevForge GitHub Actions run affected/full QA automatically for the DEV desktop project and gate its tag-based builds on full QA.

**Architecture:** Keep the application under `projects/software-factory/multi-ai-chat-desktop[DEV]/`, but place active reusable, CI, and DEV-release workflows at the monorepo root. The QA workflow checks out DevForge and runs project commands from the DEV subdirectory; the existing V2 release workflow remains independent.

**Tech Stack:** GitHub Actions, Node.js 22.13/24, pnpm 11, Vitest, Rust/Cargo, Tauri 2, Node test runner.

**Spec:** `docs/superpowers/specs/2026-12-09-headless-qa-design.md`

## Global Constraints

- Active GitHub workflow definitions must live under the DevForge root `.github/workflows/`.
- DEV source path is `projects/software-factory/multi-ai-chat-desktop[DEV]/`.
- Manual affected runs without a reliable base SHA fall back to full QA.
- QA does not edit source, merge, sign, publish, or use live provider accounts.
- Preserve existing tests and the V2 release workflow/tag pattern.
- Limit Vitest to 2 workers and Cargo to 2 build jobs per runner.

## Review Focus

- A diff containing only another monorepo project must select no DEV test suite; test `ignores changes outside the DEV project path` in Task 1.
- A DEV adapter-only diff must not accidentally trigger app/Rust suites; test `classifies adapter-only project changes` in Task 1.
- An affected run with no trustworthy base must run full QA; test the workflow conditions in Task 3 via manual full/affected workflow runs.
- A DEV tag must gate all platform builds on one full QA run without colliding with the V2 tag workflow; verify trigger patterns and job dependencies in Task 3.
- Startup failure must still run identity-verified shutdown and appear as a failed QA gate; inspect the smoke cleanup and report conditions in Task 3.

---

### Task 1: DEV change classifier

**Files:**
- Create: `projects/software-factory/multi-ai-chat-desktop[DEV]/scripts/qa/classify-changes.mjs`
- Create: `projects/software-factory/multi-ai-chat-desktop[DEV]/scripts/qa/tests/classify-changes.test.mjs`
- Modify: `projects/software-factory/multi-ai-chat-desktop[DEV]/package.json`

**Interfaces:**
- Produces `classifyChangedPaths(paths, projectPath) -> { adapters: boolean, app: boolean }`; only paths under `projectPath` count, then paths are classified relative to that project.

- [ ] Write tests for adapter-only, app-only, mixed, unrelated-monorepo, and empty path lists.
- [ ] Run `pnpm --dir "D:\DevForge-headless-qa\projects\software-factory\multi-ai-chat-desktop[DEV]" exec node --test scripts/qa/tests/classify-changes.test.mjs` and confirm the missing-module failure.
- [ ] Implement the classifier and the Git diff/output adapter; filter by the literal project path before classifying.
- [ ] Add `qa:verify`, cap `test` at 2 workers, and include QA routing tests in `verify`.
- [ ] Run the focused QA tests and full `pnpm verify`; require all checks to pass.

### Task 2: Reusable root Headless QA workflow

**Files:**
- Create: `.github/workflows/headless-qa.yml`
- Test: GitHub workflow parser and a manual `full` run after PR branch publication.

**Interfaces:**
- Consumes `qa_mode` (`affected`/`full`) and optional full `base_sha` through `workflow_call`; exposes `workflow_dispatch` with full as the default.
- Runs app commands in `projects/software-factory/multi-ai-chat-desktop[DEV]/` and gives setup-node the nested pnpm lockfile path.

- [ ] Add scope classification with `fetch-depth: 0`, limited permissions, and fallback-to-full conditions.
- [ ] Add adapter validation, frontend/agent verification, the three-platform Rust test/Clippy matrix, and Windows DEV startup smoke.
- [ ] Add identity-verified smoke cleanup and an always-run summary with `PASS`/`FAIL`/`SKIPPED`/`UNVERIFIED`.
- [ ] Confirm the reusable workflow has no write permission and its report job fails on failed/cancelled required checks.

### Task 3: Root CI and DEV release callers

**Files:**
- Create: `.github/workflows/multi-ai-chat-dev-ci.yml`
- Create: `.github/workflows/multi-ai-chat-dev-release.yml`
- Preserve: `.github/workflows/multi-ai-chat-release.yml`

**Interfaces:**
- CI calls the reusable workflow in affected mode for PRs and main pushes; PR base SHA is supplied when available.
- DEV release runs full QA once before its platform matrix on `v*` tags; its output is a draft release for maintainer review.

- [ ] Add automatic PR/main CI triggers; expose manual QA through the reusable workflow's `workflow_dispatch` entry point.
- [ ] Add the DEV `v*` release caller, enforce `needs: headless-qa` for every build, and prefix artifact paths with the DEV project path.
- [ ] Verify the existing V2 `multi-ai-chat-desktop-v*` release trigger remains unchanged.
- [ ] Run workflow lint/validation where available; after pushing the branch, inspect GitHub Actions results for the PR.

### Task 4: Operator guidance and delivery

**Files:**
- Create: `projects/software-factory/multi-ai-chat-desktop[DEV]/docs/HEADLESS_QA.md`
- Modify: `projects/software-factory/multi-ai-chat-desktop[DEV]/README.md`

- [ ] Document trigger behavior, result labels, resource limits, manual runs, and verification limits.
- [ ] Verify the full app suite, inspect the final diff, push the feature branch, create a PR, and confirm the PR QA run; do not merge.