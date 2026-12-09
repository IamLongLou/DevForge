# Headless QA for MultiAIChat DEV in DevForge

## Intent

Run the DEV application's automated quality checks on GitHub Actions so they do not consume the developer's local CPU and memory, while making clear which parts were and were not verified.

## Goals

- Provide one reusable GitHub Actions QA workflow for pull requests, pushes, manual runs, and DEV release builds.
- Support `affected` and `full` QA modes. Manual runs default to `full` when no reliable change base is available.
- Reuse existing frontend, adapter, and Rust checks; cap test and compiler parallelism on hosted runners.
- On full/app-affected runs, automatically launch the DEV app on a Windows runner and confirm its control-pane readiness marker.
- Publish a concise job summary that distinguishes `PASS`, `FAIL`, `SKIPPED`, and `UNVERIFIED`.
- Gate DEV release builds on successful full QA without rerunning the same full suite on every platform build runner.
- Put active workflow files in the DevForge repository's root `.github/workflows`; run project commands from `projects/software-factory/multi-ai-chat-desktop[DEV]/`.

## Non-goals

- Do not add live provider login/conversation tests, visual-layout assertions, signing policy changes, or automatic release publication to the QA workflow.
- Do not claim that a green CI result verifies real provider accounts, WebViews, IPC, or updater behavior.
- Do not remove or weaken existing tests and checks.
- Do not change the existing V2 release workflow.

## Approaches

- **Keep project-local workflows:** smallest local change, but GitHub does not discover workflow files nested below the repository root.
- **Create root-level DevForge workflows (selected):** root CI and release workflows call one reusable QA implementation and execute commands in the DEV project directory. This is the only approach that makes Actions run in the target monorepo without relocating the project.

## Design

- Add `.github/workflows/headless-qa.yml` at the DevForge root as a reusable workflow and manual entry point with `affected`/`full` selection.
- Add a root-level CI caller for pull requests and pushes to `main`; classify only changes under the DEV project path.
- Add a root-level DEV release workflow for `v*` tags. It runs reusable `full` QA once before the platform build matrix; preserve the existing V2 release workflow and its tag pattern.
- Add a Windows-only DEV startup smoke using the existing agent launcher with a bounded readiness timeout and identity-verified shutdown.
- Bound Vitest workers and Cargo build jobs in CI. Emit an always-run summary of job results; skipped scope is labeled `SKIPPED`, startup smoke reports `PASS`/`FAIL`/`SKIPPED`, and real provider-account checks remain `UNVERIFIED`.
- Keep QA read-only and separate from build, signing, and release-publication permissions.

## Constraints and implementation calls

- Keep the DEV project at `projects/software-factory/multi-ai-chat-desktop[DEV]/`; checkout the monorepo root and use that path as the run working directory.
- Retain pinned GitHub Actions and current package/test commands where possible.
- A manual `affected` run without a trustworthy comparison base falls back to `full`, avoiding an incomplete green result.
- The startup smoke proves only that `tauri:dev` reaches the control-pane ready marker; it does not prove pixel/UI correctness, provider login/replies, complete IPC behavior, or updater installation.
- Release tags create a draft release for maintainer review; the workflow does not publish it automatically.