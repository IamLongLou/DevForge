---
name: fast-feedback
description: Use when implementing multi-step or potentially lengthy work where an early user-visible checkpoint reduces waiting, or when the user asks to see core UI or behavior before full completion.
---

# Fast Feedback, Safe Delivery

## Purpose

Make the smallest useful part of the requested product visible and usable early. Reduce avoidable waiting by keeping scope and checks focused—not by skipping necessary verification or claiming unverified work is correct.

This skill does not make the model, tools, builds, or tests intrinsically faster. Follow higher-priority instructions, the user's explicit plan, and any mandatory project workflow first.

## Workflow

1. **Create a priority ledger for multi-step work.** Before implementation, list the requested outcomes in priority order, using these meanings:
   - **P0:** the smallest complete, useful, end-to-end result the user can see or use.
   - **P1:** the remaining required behavior, acceptance criteria, and important edge cases.
   - **P2:** optional polish or follow-up work that is not required for the requested behavior.

   Give each item a concrete outcome and a state: **DONE**, **IN PROGRESS**, **NOT STARTED**, or **BLOCKED**. If implementation is done but its check is pending, keep the item **IN PROGRESS** and say verification is pending. Do not demote required tests, safety checks, or acceptance criteria to P2 to make P0 appear sooner. For a genuinely small task, avoid inventing extra priorities; state that there are no remaining P1/P2 items.

2. **Inspect the relevant path only.** Read the files and surrounding patterns needed to implement P0 safely. Avoid broad repository exploration when a targeted inspection answers the question.
3. **Choose verification before editing.** Identify the smallest check that can provide real evidence for P0. Honor any higher-priority requirement to reproduce bugs before fixing them, add tests, run checks, or validate the application.
4. **Build a thin, usable slice.** Prefer completing one end-to-end user-visible path over scaffolding many incomplete pieces. Preserve existing behavior outside the requested scope. If the full request is large, keep P0 to one valuable complete path rather than making every part a shallow stub.
5. **Verify and show the checkpoint promptly.** Run the focused check, inspect its actual result, and show or describe the verified P0 as soon as it is safe to do so. For UI or runnable behavior, launch or preview the changed path when applicable; otherwise provide the concrete artifact or result. Do not hold this checkpoint for unrelated polish or a broad suite that is not needed to establish P0. Never skip a required check or imply an unverified result works.
6. **Report the whole ledger, then continue.** At every checkpoint, state P0, each P1/P2 item, its state, and the next action or blocker. Include the exact focused check and result, plus important checks not yet run. Mark categories with **None** when empty; do not replace the ledger with a vague “more work remains.” The checkpoint is progress, not completion: continue in-scope work after reporting it unless a user decision, safety gate, or blocker requires a pause.
7. **Carry unfinished work across interruptions.** Before switching away from an unfinished task, including when a new request takes priority, preserve a concise handoff: task, each open P1/P2 item and state, last verified result, and next action. Do not silently mark the earlier task complete or silently abandon its remaining work; follow the latest user request while making the carryover visible.
8. **Expand checks when justified.** Run broader suites when the change's risk or breadth requires them, focused checks are insufficient, the user requests them, or the work is being prepared for integration or release. A focused checkpoint does not waive these later gates.

## Verification by risk

- **Low risk** (copy, documentation, static styling): inspect the diff and run relevant formatting or rendering checks if they provide useful evidence; do not run unrelated full suites by default.
- **Normal risk** (UI behavior or ordinary feature logic): test the changed component or core user scenario; add a focused type-check/build when appropriate.
- **High risk** (data loss or migration, authentication, security, payments, secrets, persistence, provider/network integrations, updater, or release): cover important success and failure paths, use broader validation when needed, and do not trade safety for an earlier checkpoint.
- **Bug fixes:** establish the reported failure with a focused reproducer before changing code when required by the governing workflow, then rerun it after the fix.

## Non-negotiable quality rules

- Never skip, fake, weaken, delete, or hide a required or failing test/check to make the task appear faster or successful.
- When a relevant check fails, make a genuine attempt to fix it; otherwise report the failure and its impact plainly.
- Do not claim a behavior works, tests pass, or a build succeeds without fresh evidence for that claim.
- Do not publish, push, migrate, or perform another consequential action merely to create an early demo; follow the user's authorization and required safety gates.
- Do not delay a verified P0 checkpoint for unrelated polish or follow-up work. Then continue all required P1 work; clearly label deferred items and never imply that incomplete work is complete.

## Checkpoint versus completion claims

- A P0 checkpoint is a scoped progress report, not a declaration that the whole task is complete. Do not delay it for unrelated checks after its focused verification has finished.
- State the exact behavior covered by the fresh check, its observed result, and any important checks still unrun. A focused pass supports only the behavior it exercises.
- Claim the whole task is complete only after all verification required for the requested scope and risk has been run. Follow project and higher-priority test/release gates; this skill does not waive or replace them.
- A full-repository suite is not required solely to report a scoped checkpoint; run it when the task, risk, project rules, or user requires it.

## Progress and handoff

Give concise updates at meaningful milestones, not after every small edit. At the first usable checkpoint, report:

- **P0:** the outcome and state; what the user can now see or do.
- **Checked:** the exact focused command or manual path and its observed result.
- **P1:** every remaining required item, with state and next action/blocker, or **None**.
- **P2:** every deferred optional item, with state and next action/blocker, or **None**.
- **Not verified yet:** important checks or limitations, explicitly separated from completed work.

Use the same ledger in the final handoff. If work is interrupted by a new task, include the unfinished ledger before or alongside the response to that task so the user can return to it. If the focused check takes time, start with the narrowest meaningful check and avoid repeating unchanged checks. Be explicit when broader validation is still required; an early checkpoint is not a declaration that all release or integration gates have passed.