# Headless QA

Headless QA runs project checks on GitHub-hosted runners, keeping test and compiler load off a developer's computer. The active workflows live at the [DevForge repository root](../../../../.github/workflows/headless-qa.yml), because GitHub does not discover workflow files nested inside the DEV project. QA reports evidence; it does not edit source, merge changes, sign builds, or publish releases.

## When it runs

- Pull requests call the [DEV CI workflow](../../../../.github/workflows/multi-ai-chat-dev-ci.yml) in `affected` mode. Changes outside this DEV project select no DEV suite.
- Pushes to `main` run full QA. A PR with an adapter-only change runs adapter validation; app changes run frontend/agent verification, Rust tests and Clippy on Windows, macOS, and Linux, plus the startup smoke for the selected target.
- The [Headless QA workflow](../../../../.github/workflows/headless-qa.yml) can be started manually from **Actions → Headless QA → Run workflow**. The target defaults to DEV; choose V2 to check `multi-ai-chat-desktop-v2`. Choose `full` for the complete check set. `affected` without a full base commit ID deliberately falls back to full QA.
- Pushing a `v*` tag runs the [DEV release workflow](../../../../.github/workflows/multi-ai-chat-dev-release.yml): full QA must pass before the platform build matrix starts. The workflow creates a draft release for maintainer review; it does not publish automatically. The existing V2 release remains on its separate `multi-ai-chat-desktop-v*` tags.
- Pushing a `multi-ai-chat-desktop-v*` tag runs Full QA against the V2 source before V2 release verification and platform builds. The V2 release workflow also requires QA success before publishing its updater manifest.

## What the results mean

- `PASS`: the named automated check completed successfully.
- `FAIL`: a required check failed or was cancelled; inspect that job's log before deciding what to change.
- `SKIPPED`: the selected change scope did not require that suite, or the scope router is unnecessary for a full run. It is not a pass for that check.
- `UNVERIFIED`: the check needs evidence this workflow cannot safely produce, such as a real provider account or installing an updater on a user's device.

The report includes QA input validation. Unsupported modes or targets fail before suites run. In Full QA, every selected suite must pass; a missing/skipped required check fails the report and blocks the release gate.

The Windows startup smoke uses the selected target's agent launcher, which builds injected scripts, waits up to five minutes for the current run's `[MAC_AGENT] READY control-pane` marker, then asks the identity-checking stop helper to terminate that run. It confirms startup readiness only; it does not assess visual layout, provider login/send/receive, complete IPC behavior, or updater installation.

Vitest is capped at two workers and Cargo at two build jobs per runner. Test failures remain visible and block the QA workflow. GitHub branch protection must separately require the DEV CI status check if merges should be blocked by a failed PR run.

## Maintainer response

Use the failing job log and the report table to identify the failed surface. An agent may inspect the evidence and prepare a scoped fix, but code changes, provider-account access, merge, signing, and publishing remain under maintainer control. Re-run `full` after a fix when the affected check is not sufficient to establish confidence.