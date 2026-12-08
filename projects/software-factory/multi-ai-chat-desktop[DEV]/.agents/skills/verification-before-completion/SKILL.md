---
name: verification-before-completion
description: Use when making claims that a change is fixed, complete, passing, integration-ready, or release-ready, or before committing or creating a PR.
---

# Verification Before Completion

## Overview

**Core principle:** Evidence before claims, always; keep each claim within the scope of its evidence.

**Violating the letter of this rule is violating the spirit of this rule.**

## The Iron Law

```
NO CLAIM STRONGER THAN FRESH VERIFICATION EVIDENCE
```

Each check supports only the behavior and scope it actually covers. A focused check may support a scoped progress checkpoint, but it does not prove the whole task is complete or that unrelated suites pass.

## The Gate Function

```
BEFORE claiming a change works, is fixed, passes, or is complete:

1. DEFINE: What exact behavior and scope does the claim cover?
2. IDENTIFY: What relevant command or check can prove that claim?
3. RUN: Execute that check fresh and completely; use the full required suite when the claim or project gate requires it.
4. READ: Full output, check exit code, count failures
5. VERIFY: Does output confirm the claim at that scope?
   - If NO: State actual status with evidence
   - If YES: State claim WITH evidence
6. ONLY THEN: Make the claim, and state material checks that remain unrun

Do not present a focused result as proof of broader completion. Follow any project, user, or higher-priority requirement for additional validation.
```

## Common Failures

| Claim | Requires | Not Sufficient |
|-------|----------|----------------|
| A focused behavior passes | Fresh focused test/check output for that behavior | Previous run, "should pass" |
| The full test suite passes | Full required suite output: 0 failures | A focused test, extrapolation |
| Linter clean | Linter output: 0 errors | Partial check, extrapolation |
| Build succeeds | Build command: exit 0 | Linter passing, logs look good |
| Bug fixed | Test original symptom: passes | Code changed, assumed fixed |
| Regression test works | Red-green cycle verified | Test passes once |
| Agent completed | VCS diff shows changes | Agent reports "success" |
| Requirements met | Line-by-line checklist | Tests passing |

## Red Flags - STOP

- Using "should", "probably", "seems to"
- Expressing satisfaction before verification ("Great!", "Perfect!", "Done!", etc.)
- About to commit/push/PR without verification
- Trusting agent success reports
- Presenting partial verification as proof of full completion
- Thinking "just this once"
- Tired and wanting work over
- **ANY wording implying a verified claim without fresh evidence for that claim's scope**

## Rationalization Prevention

| Excuse | Reality |
|--------|---------|
| "Should work now" | RUN the verification |
| "I'm confident" | Confidence ≠ evidence |
| "Just this once" | No exceptions |
| "Linter passed" | Linter ≠ compiler |
| "Agent said success" | Verify independently |
| "I'm tired" | Exhaustion ≠ excuse |
| "This focused check proves the whole task" | It supports only the behavior it exercises; disclose scope and remaining checks. |
| "Different words so rule doesn't apply" | Spirit over letter |

## Key Patterns

**Tests:**
```
✅ [Run full required test command] [See: 34/34 pass] "All tests pass"
❌ "Should pass now" / "Looks correct"
```

For a scoped checkpoint, report the focused command and result (for example, "the settings component test passed"); do not generalize it to the full suite.

**Regression tests (TDD Red-Green):**
```
✅ Write → Run (pass) → Revert fix → Run (MUST FAIL) → Restore → Run (pass)
❌ "I've written a regression test" (without red-green verification)
```

**Build:**
```
✅ [Run build] [See: exit 0] "Build passes"
❌ "Linter passed" (linter doesn't check compilation)
```

**Requirements:**
```
✅ Re-read plan → Create checklist → Verify each → Report gaps or completion
❌ "Tests pass, phase complete"
```

**Agent delegation:**
```
✅ Agent reports success → Check VCS diff → Verify changes → Report actual state
❌ Trust agent report
```

## When To Apply

**ALWAYS before:**
- Claiming a change is fixed, complete, passing, integration-ready, or release-ready
- Committing, creating a PR, or reporting the task as complete
- Reporting progress that asserts a behavior works; match the claim to fresh evidence for that behavior
- Delegating work whose result will be reported as verified

**Rule applies to:**
- Exact phrases
- Paraphrases and synonyms
- Claims about correctness or completion, including paraphrases and implications
