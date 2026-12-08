# Dynamic workflow seats

## Intent

Let users add AI seats to Debate, Consult, Roundtable, and Brainstorm when they want more contributors, while keeping the existing four-seat default and showing useful results even when a provider fails. Fix the Settings dialog's unbounded loading state so a stalled native settings call cannot leave it spinning forever.

## Goals and non-goals

- Keep four default seats: Consult has initial answers 1 and 2, one reviewer, and one summary; Debate has one pro, one con, one judge, and one summary; Roundtable and Brainstorm start with four speakers.
- Add `+` controls to Consult initial-answer and review groups, Debate pro/con/judge groups, and the Roundtable/Brainstorm speaker group. Added seats are temporary for the current workflow run, can be removed before sending, and do not alter the selected-provider list or saved settings.
- Assign added seats only from providers the user has already selected and that are available; do not silently add an AI to the target list.
- On an explicit provider error or a 3-minute inactivity / 10-minute per-seat timeout, record that seat as skipped and continue the other seats. Summarize successful outputs; if the summary seat itself fails, preserve prior results and show a warning.
- Bound Settings loading, show an actionable retry/error state, and keep Save disabled unless saved settings loaded successfully.
- Do not change Free, Coding, updater, or persisted base role assignments.

## Approaches

- **Temporary seats per run (chosen):** put controls in the active mode's existing Role Assignment panel in `RightToolWindow`; the count resets after that run. This matches the request to add seats only when wanted and avoids settings migrations.
- **Persist seat counts in Settings:** simpler to remember between runs, but changes durable user preferences and is not the selected behavior.
- **Derive seats from all selected providers:** existing code does this for some workflows, but it silently increases participation and conflicts with the user's latest clarification.

## Behavior

- Number Consult initial answers consecutively (`1`, `2`, `3`...). Run initial answers in parallel, then available reviewers in parallel, then the single summary seat. Debate runs pro and con speakers in alternating numbered rounds, then available judges, then the single summary seat. Roundtable keeps five rounds; Brainstorm keeps its twelve rounds and rotating speaker order. New speaker seats participate in each round.
- Keep current selected targets unchanged. A new seat must be explicitly added and assigned from the existing selected/available providers. If none are available, disable `+` and direct the user to select/open another AI.
- Provider failures are isolated per seat; later steps receive only successful outputs. A failed final summary does not erase prior answers.
- If Settings loading does not settle within 15 seconds, stop showing the spinner, present an error and retry action, and do not allow saving fallback defaults over the user's preferences.

## Verification

- Add failing tests first for dynamic seat counts/labels, graph participation without auto-adding targets, failure/timeout continuation, and Settings load timeout/retry behavior.
- Run focused tests during implementation, then the project test suite and typecheck because the changes cross UI, settings loading, graph construction, and execution.

## Builder calls

- Keep base role-provider customization and persistence as-is; only added seats and their current-run assignments are temporary.
- Remove only seats added beyond the defaults; the default seats remain present.
- A timeout applies to individual role steps in the four requested modes, not Free or Coding.