---
name: using-superpowers
description: Use when working on this repository's code, tests, documentation, configuration, builds, or application behavior, or when a user explicitly asks for skill guidance. Skip unrelated general questions and small talk.
---

<SUBAGENT-STOP>
If you were dispatched as a subagent to execute a specific task, ignore this skill.
</SUBAGENT-STOP>

<EXTREMELY-IMPORTANT>
First classify the latest request. A project-related request asks to inspect, explain, change, test, build, run, or troubleshoot this repository or its application. A general question, small talk, or OS/hardware issue not connected to this repository or application is out of scope.

For project-related requests, check for skills whose stated triggers directly match the task and use only those skills. An explicit request for skill guidance also qualifies.

For out-of-scope requests, do not inspect or invoke skill documents; answer normally. A question being technical, by itself, does not make it project-related.
</EXTREMELY-IMPORTANT>

## The Rule

For a project-related request, read any matching skill before responding or taking action — including clarifying questions, exploring the codebase, or checking files. Do not load skills whose triggers do not match. For out-of-scope requests, skip skill discovery and answer directly.

**Before planning project implementation:** if you haven't already brainstormed and the brainstorming skill applies, invoke it first.

Then announce "Using [skill] to [purpose]" and follow the skill exactly. If it has a checklist, create a todo per item.

## Skill Priority

When multiple skills apply, process skills come first — they set the approach, then implementation skills (frontend-design, etc.) carry it out. Brainstorming and systematic-debugging are Superpowers' most common process skills, but the rule holds for any of them.

- "Let's build X" → superpowers:brainstorming first, then implementation skills.
- "Fix this bug" → superpowers:systematic-debugging first, then domain skills.

## Red Flags

These thoughts mean STOP—you're rationalizing:

| Thought | Reality |
|---------|---------|
| "This is a simple project question" | Check only for a skill whose trigger directly matches. |
| "This is a general or off-topic question" | Do not inspect skill documents; answer normally. |
| "A skill exists in the list" | Availability alone does not make it relevant to the request. |
| "The request is technical" | Technical subject matter alone does not make it project-related. |
| "I need to explore the project first" | If a matching skill applies, read it before exploring. |

## Portable Agent Use

These are standard Agent Skills, not provider-specific commands. Junie discovers
project skills from `.junie/skills`; use the matching `SKILL.md` by its `name`
and `description` instead of assuming a slash command. Other assistants may
discover the shared copies in `.agents/skills`.

Before using any optional capability, check that it is actually available in
the current session. Follow
[`references/portable-agent-tools.md`](references/portable-agent-tools.md) for
single-agent, text-only, and shell-compatible fallbacks. Platform-specific
reference files are optional and apply only when the current assistant matches.

## User Instructions

User instructions and project instruction files loaded by the current assistant take precedence over optional skill defaults. Apply skills only within the scope above, and follow the user's direction about optional workflows unless a higher-priority instruction requires otherwise.
