---
name: rust-quality
description: Use when writing, refactoring, or reviewing Rust code in this Tauri application, especially ownership, error handling, async code, public APIs, or unsafe blocks.
license: MIT
---

# Rust Quality for This Application

Apply Rust-specific design and review guidance to `src-tauri`. This is an application crate even though Tauri builds it as a library target; apply public-library API rules only when an item is genuinely consumed as a public API. Read `src-tauri/Cargo.toml` for the edition, MSRV, features, and existing dependencies before recommending language features or new crates.

## Writing and changing Rust

- Model ownership directly: borrow data that is only read, take ownership when storing or consuming it, and prefer moving fields over cloning solely to satisfy the borrow checker. Use `Arc`, locks, or interior mutability only when shared state is part of the design.
- Use `Option` for normal absence and `Result` for recoverable failures. Reserve panics/assertions for violated internal invariants; do not use `unwrap()` or `expect()` on values that can be invalidated by user input, files, IPC, or other external data.
- Make state and invariants clear with concrete types and enums where that improves correctness. Avoid speculative abstractions, unnecessary generic APIs, and type machinery that makes this application harder to follow.
- Keep errors actionable and preserve their causes/context. Prefer the error patterns and dependencies already present in the crate; do not add an error-handling dependency just to match a generic recommendation.
- In async code, keep lock guards and other short-lived borrows out of `.await` points where possible. Do not block a runtime thread with long CPU-bound or blocking I/O work; use the project's established async/runtime patterns.
- Keep `unsafe` rare and local. Every unsafe block or impl needs a `// SAFETY:` explanation of the invariant it relies on; every unsafe function needs a `# Safety` contract. Do not use `unsafe` to silence ownership or `Send`/`Sync` errors.
- Keep visibility private unless cross-module use requires more. For genuine public APIs, design borrowed inputs deliberately, document errors/panics/safety, and maintain trait-contract consistency (`Eq`/`Ord`/`Hash`).
- Follow `rustfmt`, existing import/layout conventions, and local logging/error patterns. Measure before optimizing; do not introduce dependencies, lint policy, or abstractions without a project need.

## Rust review

Review only the requested file/module/diff and the surrounding code needed to establish behavior. Treat this as application code unless the repository shows real downstream library consumers. Prioritize correctness and security before style:

1. Reachable panics, incorrect state transitions, lost error context, or input validation gaps.
2. Unsound or unjustified `unsafe`, unsafe invariants without documentation, and incorrect `Send`/`Sync` assumptions.
3. Async/locking hazards, blocking work on the runtime, and resource lifecycle errors.
4. Ownership/cloning problems, confusing types, and needless coupling or abstraction.
5. Missing behavior tests or useful documentation for externally visible behavior.

For each finding, cite `file:line`, explain the concrete consequence and relevant Rust rule, and suggest the smallest appropriate fix. Group repeated instances. Use `Must fix`, `Should fix`, and `Consider` to distinguish severity; state when a concern is only stylistic. Do not rewrite the code unless asked. Follow the existing `requesting-code-review` and `receiving-code-review` skills for general review workflow.

## Tests and checks

- Follow `test-driven-development` for behavior changes and `systematic-debugging` for failures; this skill does not replace those workflows.
- Check the current toolchain and project scripts before choosing commands. For Rust changes, run the focused Rust check/test that applies; `cargo fmt --manifest-path src-tauri/Cargo.toml -- --check` can verify formatting. Run the relevant project checks from `package.json` when the change crosses into frontend or app configuration.
- Use clippy or additional lint flags only when supported by the project configuration and toolchain. Do not impose library-only documentation rules, Bevy conventions, `--all-features`, or an upstream linter configuration on this app without evidence they apply.
- State exactly which checks ran and any material checks that remain unrun, following `verification-before-completion`.