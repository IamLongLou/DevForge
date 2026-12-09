# Headless QA input validation

## Intent

Prevent a reusable Headless QA workflow caller from passing an unsupported `qa_mode` and receiving a green result when every test suite was skipped.

## Goals and non-goals

- Accept only `full` and `affected`, and fail before QA suites start when the mode is invalid.
- Keep the documented fallback from `affected` with no `base_sha` to full QA.
- Keep suite selection, release gating, and existing check commands unchanged.
- Do not add validation for unrelated workflow inputs or alter provider/updater checks.

## Approaches

- **Validate at the start (selected):** add a small validation job and make QA jobs depend on it. This reports bad input before suite execution and keeps the existing scope router's `SKIPPED` meaning for full runs.
- **Fail in the final report:** validate only when the report runs. This needs fewer workflow dependencies, but discovers the invalid mode later and can leave the workflow looking like it did useful work when no suites ran.

The user selected validation at the start.

## Design

- Add a small QA input validator with unit tests for `full`, `affected`, and unsupported values.
- Add a lightweight validation job before the scope and suite jobs. Require validation success for all suite jobs; let the always-run report record validation failure and fail the workflow.
- Update the Headless QA documentation/report table to identify input validation, while preserving all current suite routing and release behavior.

## Constraints and verification

- Follow the repository's existing Node test conventions and pinned Actions conventions.
- Run the new validator tests red before implementation, then green; run `pnpm qa:verify` and validate workflow consistency after the change.
- GitHub-hosted execution cannot be proven from this local checkout.