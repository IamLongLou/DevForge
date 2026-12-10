---
name: writing-skills
description: Use when creating new skills, editing existing skills, or verifying skills work before deployment
---

# Writing Skills

## Overview

**Writing skills IS Test-Driven Development applied to process documentation.**

Skills live in the current assistant's documented skill directory. In this
project, the shared source is `.agents/skills`, and Junie reads project copies
from `.junie/skills`; use the location the active assistant actually supports.

Test a behavior-shaping skill with a realistic scenario before and after the
change. Use a fresh independent assistant only when the current environment
provides one and the user wants it; otherwise label the result as self-review.

**Core principle:** Do not claim a skill was behavior-tested unless a real
assistant used the scenario. Static checks verify structure and links, not
whether another model follows the instructions.

**REQUIRED BACKGROUND:** You MUST understand superpowers:test-driven-development before using this skill. That skill defines the fundamental RED-GREEN-REFACTOR cycle. This skill adapts TDD to documentation.

**Format guidance:** Keep skills within the open Agent Skills format and use
the shared portability rules in
`../using-superpowers/references/portable-agent-tools.md`. Do not require a
provider-specific API, paid model, or proprietary agent command.

## What is a Skill?

A **skill** is a reference guide for proven techniques, patterns, or tools. Skills help future agents find and apply effective approaches.

**Skills are:** Reusable techniques, patterns, tools, reference guides

**Skills are NOT:** Narratives about how you solved a problem once

## TDD Mapping for Skills

| TDD Concept | Skill Creation |
|-------------|----------------|
| **Test case** | Realistic scenario; independent assistant when available |
| **Production code** | Skill document (SKILL.md) |
| **Test fails (RED)** | Observe a baseline violation without the skill, if a test assistant is available |
| **Test passes (GREEN)** | Verify the same scenario after the skill change, if available |
| **Refactor** | Close loopholes while maintaining compliance |
| **Write test first** | Run baseline scenario BEFORE writing skill |
| **Watch it fail** | Document exact rationalizations agent uses |
| **Minimal code** | Write skill addressing those specific violations |
| **Watch it pass** | Verify agent now complies |
| **Refactor cycle** | Find new rationalizations → plug → re-verify |

The entire skill creation process follows RED-GREEN-REFACTOR.

## When to Create a Skill

**Create when:**
- Technique wasn't intuitively obvious to you
- You'd reference this again across projects
- Pattern applies broadly (not project-specific)
- Others would benefit

**Don't create for:**
- One-off solutions
- Standard practices well-documented elsewhere
- Project-specific conventions (put in your instructions file)
- Mechanical constraints (if it's enforceable with regex/validation, automate it—save documentation for judgment calls)

## Skill Types

### Technique
Concrete method with steps to follow (condition-based-waiting, root-cause-tracing)

### Pattern
Way of thinking about problems (flatten-with-flags, test-invariants)

### Reference
API docs, syntax guides, tool documentation (office docs)

## Directory Structure


```
skills/
  skill-name/
    SKILL.md              # Main reference (required)
    supporting-file.*     # Only if needed
```

**Flat namespace** - all skills in one searchable namespace

**Separate files for:**
1. **Heavy reference** (100+ lines) - API docs, comprehensive syntax
2. **Reusable tools** - Scripts, utilities, templates

**Keep inline:**
- Principles and concepts
- Code patterns (< 50 lines)
- Everything else

## Writing SKILL.md

A skill's `description` says only when to use it: triggering conditions and
symptoms, starting with "Use when...". It never summarizes the skill's
workflow, because an agent that reads a workflow summary follows it instead
of reading the skill.

When you write or change a skill's frontmatter, name or description, or
need to cut its size, read [references/discovery.md](references/discovery.md):
the SKILL.md template, description and keyword guidance, naming, token
budgets, and cross-referencing other skills.

## Flowcharts

When you add or change a flowchart in a skill, read
[references/flowcharts.md](references/flowcharts.md) first: when a flowchart
earns its place, the graphviz conventions, and how to render one.

## Code Examples

**One excellent example beats many mediocre ones**

Choose most relevant language:
- Testing techniques → TypeScript/JavaScript
- System debugging → Shell/Python
- Data processing → Python

**Good example:**
- Complete and runnable
- Well-commented explaining WHY
- From real scenario
- Shows pattern clearly
- Ready to adapt (not generic template)

**Don't:**
- Implement in 5+ languages
- Create fill-in-the-blank templates
- Write contrived examples

You're good at porting - one great example is enough.

## File Organization

### Self-Contained Skill
```
defense-in-depth/
  SKILL.md    # Everything inline
```
When: All content fits, no heavy reference needed

### Skill with Reusable Tool
```
condition-based-waiting/
  SKILL.md    # Overview + patterns
  example.ts  # Working helpers to adapt
```
When: Tool is reusable code, not just narrative

### Skill with Heavy Reference
```
pptx/
  SKILL.md       # Overview + workflows
  pptxgenjs.md   # 600 lines API reference
  ooxml.md       # 500 lines XML structure
  scripts/       # Executable tools
```
When: Reference material too large for inline

Invoke bundled scripts through an interpreter supported by the current shell
(for example, `node scripts/tool.js`). If a script requires an unavailable
shell, provide a documented alternative or mark that check unavailable; do not
install a shell just to run an optional skill helper.

## The Documentation Test Gate

For behavior-changing skill edits, identify the behavior or gap first and use
a realistic scenario to check the instructions. Run independent before/after
scenarios only when an independent assistant is actually available and the
user authorizes its use. If not, do a focused self-review plus structural and
link checks, and explicitly record that cross-agent behavior was not verified.
Do not claim a behavior test passed when no assistant ran it.

**Background:** `test-driven-development` explains the RED-GREEN-REFACTOR
pattern. Apply it to skill behavior where a test environment exists; static
documentation checks do not replace behavioral evidence.

## Testing All Skill Types

Different skill types need different test approaches:

### Discipline-Enforcing Skills (rules/requirements)

**Examples:** TDD, verification-before-completion, designing-before-coding

**Test with:**
- Academic questions: Do they understand the rules?
- Pressure scenarios: Do they comply under stress?
- Multiple pressures combined: time + sunk cost + exhaustion
- Identify rationalizations and add explicit counters

**Success criteria:** Agent follows rule under maximum pressure

### Technique Skills (how-to guides)

**Examples:** condition-based-waiting, root-cause-tracing, defensive-programming

**Test with:**
- Application scenarios: Can they apply the technique correctly?
- Variation scenarios: Do they handle edge cases?
- Missing information tests: Do instructions have gaps?

**Success criteria:** Agent successfully applies technique to new scenario

### Pattern Skills (mental models)

**Examples:** reducing-complexity, information-hiding concepts

**Test with:**
- Recognition scenarios: Do they recognize when pattern applies?
- Application scenarios: Can they use the mental model?
- Counter-examples: Do they know when NOT to apply?

**Success criteria:** Agent correctly identifies when/how to apply pattern

### Reference Skills (documentation/APIs)

**Examples:** API documentation, command references, library guides

**Test with:**
- Retrieval scenarios: Can they find the right information?
- Application scenarios: Can they use what they found correctly?
- Gap testing: Are common use cases covered?

**Success criteria:** Agent finds and correctly applies reference information

## Common Rationalizations for Skipping Testing

| Excuse | Reality |
|--------|---------|
| "Skill is obviously clear" | Clear to you does not establish that another assistant will follow it; use an independent scenario when available. |
| "It's just a reference" | References can have gaps; check links and run a retrieval scenario when possible. |
| "Testing is overkill" | Validate structure and links; distinguish those checks from cross-agent behavior tests. |
| "I'll test if problems emerge" | Test behavior before deployment when a suitable independent assistant is available. |
| "Too tedious to test" | Prefer a focused scenario; do not substitute a paid API or fabricated agent. |
| "I'm confident it's good" | Confidence is not test evidence; record what was and was not checked. |
| "Academic review is enough" | Reading is not agent use; label a self-review honestly. |
| "No time to test" | Report unverified behavior as a limitation rather than claiming success. |

Always validate the document. Run independent behavior tests when available and
authorized; otherwise disclose that cross-agent behavior remains unverified.

## Match the Form to the Failure

Before writing guidance, classify the baseline failure. The form that bulletproofs one failure type measurably backfires on another.

| Baseline failure | Right form | Wrong form |
|---|---|---|
| Skips/violates a rule under pressure (knows better, does it anyway) | Prohibition + rationalization table + red flags (see references/bulletproofing.md) | Soft guidance ("prefer...", "consider...") |
| Complies, but output has the wrong shape (bloated prompt, buried verdict, restated spec) | Positive recipe or contract: state what the output IS — its parts, in order | Prohibition list ("don't restate", "never narrate") |
| Omits a required element from something they already produce | Structural: REQUIRED field or slot in the template they fill in | Prose reminders near the template |
| Behavior should depend on a condition | Conditional keyed to an observable predicate ("if the brief exists, reference it") | Unconditional rule + exemption clauses |

**Why prohibitions backfire on shaping problems:** under a competing incentive ("make the prompt self-contained"), agents negotiate with "don't X". In head-to-head wording tests on dispatch-prompt guidance, the prohibition arm produced clearly more of the unwanted content than the recipe arm (fully separated distributions), and trended worse than even the no-guidance control — micro-test your own case rather than assuming, but never reach for the prohibition by default. A recipe leaves nothing to negotiate: the output matches the stated shape or it doesn't.

**Rules for whichever form you pick:**
- **No nuance clauses.** "Don't X unless it matters" reopens the negotiation — appending a single nuance clause to a winning recipe degraded it from consistent to noisy in the same wording tests. Express a real exception as its own conditional on an observable predicate.
- **Exemption clauses don't scope.** "This limit doesn't apply to code blocks" still suppresses code blocks. If part of the output must be exempt, restructure so the rule can't reach it.

## Bulletproofing Against Rationalization

When the baseline failure is a discipline failure, read
[references/bulletproofing.md](references/bulletproofing.md) before you write
the guidance: closing loopholes, the spirit-vs-letter line, the
rationalization table, and the red-flags list.

## RED-GREEN-REFACTOR for Skills

Follow the TDD cycle:

### RED: Write Failing Test (Baseline)

If an independent test assistant is available and the user wants it, run the
pressure scenario WITHOUT the skill. Otherwise, reason through the scenario
yourself and record that the baseline was not independently tested. Document:
- What choices did they make?
- What rationalizations did they use (verbatim)?
- Which pressures triggered violations?

An independent baseline shows how another assistant behaves. A self-check is
useful for finding gaps, but is not evidence about other models.

### GREEN: Write Minimal Skill

Write skill that addresses those specific rationalizations. Don't add extra content for hypothetical cases.

If the same independent assistant is available, run the scenario WITH the
skill. Otherwise review the instruction against the scenario and label it as
unverified behavior, not a passing agent test.

### REFACTOR: Close Loopholes

When a test assistant exposes a new rationalization, add a focused counter and
re-test when that assistant is available. Do not claim a skill is bulletproof.

### Micro-Test Wording Before Full Scenarios

Full pressure-scenario runs are useful only when an independent assistant is
available at no unapproved cost. Do not call a paid API or invent a test agent.
When available, test the wording with a small controlled scenario:

1. **Fresh context when available** — use a supported, user-approved independent assistant; pass the full skill and a realistic task that tempts the failure.
2. **Include a no-guidance control when feasible.** If it doesn't exhibit the failure, there is no observed failure for that wording to fix.
3. **Use enough repetitions for the task's risk and available free usage.** Do not spend or imply paid usage without permission; state the sample count.
4. **Manually read every flagged match.** Score programmatically if you like, but template echoes and quoted counter-examples masquerade as hits; automated counts alone overstate both failure and success.
5. **Record uncertainty.** A self-review or a small number of samples cannot establish general behavior across models; tighten wording only when the observed case supports it.

Micro-tests verify observed wording behavior; they do not establish that every
assistant will follow a skill.

**Testing methodology:** See [references/portable-skill-testing.md](references/portable-skill-testing.md) for a cross-agent method that uses independent testing only when it is actually available and authorized.

## Anti-Patterns

### ❌ Narrative Example
"In session 2025-10-03, we found empty projectDir caused..."
**Why bad:** Too specific, not reusable

### ❌ Multi-Language Dilution
example-js.js, example-py.py, example-go.go
**Why bad:** Mediocre quality, maintenance burden

### ❌ Code in Flowcharts
```dot
step1 [label="import fs"];
step2 [label="read file"];
```
**Why bad:** Can't copy-paste, hard to read

### ❌ Generic Labels
helper1, helper2, step3, pattern4
**Why bad:** Labels should have semantic meaning

## STOP: Before Moving to Next Skill

After changing a skill, verify that skill's structure, local links, and relevant
behavioral scenario before moving on. For a coordinated portability update,
group edits only when they share the same rule and record any behavior checks
that could not be run.

Do not describe a static review as an agent behavior test or claim another
model complied when it did not run.

Use the checklist below for each skill, marking unavailable independent tests
as not run rather than fabricating a result.

Do not deploy silently: identify missing behavior checks and disclose them to
the user instead of describing static review as a passing agent test.

## Skill Creation Checklist (TDD Adapted)

**IMPORTANT: Create a todo for EACH checklist item below.**

**RED Phase - Write Failing Test:**
- [ ] Create a scenario suited to the skill's risk
- [ ] If an independent assistant is available, run without the skill and record its actual behavior
- [ ] Otherwise record that independent baseline testing was unavailable

**GREEN Phase - Write Minimal Skill:**
- [ ] Name uses only letters, numbers, hyphens (no parentheses/special chars)
- [ ] YAML frontmatter with required `name` and `description` fields (max 1024 chars; see [spec](https://agentskills.io/specification))
- [ ] Description starts with "Use when..." and includes specific triggers/symptoms
- [ ] Description written in third person
- [ ] Keywords throughout for search (errors, symptoms, tools)
- [ ] Clear overview with core principle
- [ ] Address specific baseline failures identified in RED
- [ ] Guidance form matches the failure type (see Match the Form to the Failure)
- [ ] For behavior-shaping guidance: test with a no-guidance control when an independent assistant is available; record actual repetitions
- [ ] Code inline OR link to separate file
- [ ] One excellent example (not multi-language)
- [ ] Run the same scenario with the skill if independent testing is available; otherwise mark cross-agent behavior unverified

**REFACTOR Phase - Close Loopholes:**
- [ ] Identify NEW rationalizations from testing
- [ ] Add explicit counters (if discipline skill)
- [ ] Build rationalization table from all test iterations
- [ ] Create red flags list
- [ ] Re-test observed loopholes when practical; do not claim a skill is bulletproof

**Quality Checks:**
- [ ] Small flowchart only if decision non-obvious
- [ ] Quick reference table
- [ ] Common mistakes section
- [ ] No narrative storytelling
- [ ] Supporting files only for tools or heavy reference

**Deployment:**
- [ ] Keep source attribution and document local changes
- [ ] Commit, push, or open a PR only when the user explicitly asks

## Discovery Workflow

How future agents find your skill:

1. **Encounters problem** ("tests are flaky")
2. **Searches skills** (greps descriptions, browses categories)
3. **Finds SKILL** (description matches)
4. **Scans overview** (is this relevant?)
5. **Reads patterns** (quick reference table)
6. **Loads example** (only when implementing)

**Optimize for this flow** - put searchable terms early and often.
