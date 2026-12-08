# Portable Skill Testing

Use this guide when changing an Agent Skill's behavior. It separates checks that
can be performed locally from evidence that requires another assistant.

## 1. State the expected behavior

Write a short scenario that would expose the gap, plus the behavior the skill
should produce. Prefer a realistic task over a question that only asks the
assistant to repeat the skill's rules.

## 2. Establish what can be tested

- If a fresh independent assistant is available and the user approves its use,
  run the scenario without the skill, record the actual behavior, then run it
  with the skill and compare.
- If no independent assistant is available, review the scenario against the
  new text yourself. Mark that as self-review; it is not evidence that another
  model will follow the skill.
- Do not call a paid API, invent a subagent, or select a model that the current
  assistant does not expose.

## 3. Match checks to the skill

| Skill type | Useful check |
|---|---|
| Discipline or safety rules | Scenario that tempts the assistant to skip the rule; inspect whether the expected step is explicit. |
| Technique | Apply it to a concrete case and one edge case. |
| Pattern | Check both a case where it applies and one where it does not. |
| Reference | Verify names, examples, local links, and a representative lookup. |

For behavior-shaping text, include a no-guidance comparison when an
independent assistant is available. Repetitions should match the risk and
available free usage; there is no universal minimum sample count. Read every
sample before drawing a conclusion.

## 4. Validate the document itself

- Keep `name` and `description` metadata valid and preserve the intended
  activation conditions.
- Check local links and referenced files.
- Use only capabilities the current assistant actually provides; include a
  manual or single-agent alternative where a workflow is optional.
- Report static checks, self-review, and independent behavior tests as
  separate kinds of evidence.

## 5. State limitations honestly

If independent testing could not be run, say that cross-agent behavior remains
unverified. Do not claim a skill is proven, bulletproof, or compliant across
models based only on reading its text.