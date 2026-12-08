# Portable Superpowers for Free AI Agents — Design

## Intent

Adapt the 15 installed Superpowers skills so they remain useful with free AI agents and are especially compatible with Junie. The user does not plan to use Claude or Codex, so their agent-specific commands and assumptions must not be required for normal use.

## Goals

- Keep the useful Superpowers workflows while making them agent- and model-neutral.
- Treat subagents, browser access, MCP, slash commands, and other specialized tools as optional capabilities; use them only when actually available, otherwise provide an inline/manual fallback.
- Keep skills installable from the shared `.agents/skills` tree and discoverable by Junie from `.junie/skills`.
- Preserve source attribution to `obra/superpowers` and make local adaptations and refresh guidance explicit.
- Avoid requiring paid model APIs, proprietary agent commands, or new runtime dependencies.

## Non-goals and anti-goals

- Do not remove core workflows merely because some agents lack optional tools.
- Do not add OpenSkills, AgentFlow, or workflows that assume Claude/Codex are available.
- Do not change unrelated project skills such as `launch-multi-ai-chat` or `ui-ux`.
- Do not claim a tool, agent, or capability exists unless the current harness confirms it.

## Constraints

- The scope is the 15 `obra/superpowers` skills in `skills-lock.json`; `ui-ux` and the app-launch skills are excluded.
- Junie discovers project skills under `.junie/skills`; the common Agent Skills location in this project is `.agents/skills`.
- The lockfile records the upstream source commit and content hashes. Local adaptations must be documented as a maintained fork and must not be misrepresented as unchanged upstream files.
- No commits are requested.

## Approaches

1. Reduce every skill to the lowest common denominator by removing tool-dependent workflows. This is simple but discards useful parallel-review and visual workflows even when an agent supports them.
2. Keep the core workflows, remove required Claude/Codex-specific instructions, and gate optional capabilities with explicit fallbacks. Install the same adapted skill content for shared Agent Skills consumers and Junie. **Selected** per the user's preference to keep the workflows while making them portable.

## Design

Adapt the 15 locked Superpowers skills in `.agents/skills` as the project-maintained, agent-neutral set, and make matching copies available in `.junie/skills`. Replace agent-specific invocations with ordinary skill/task instructions; when delegation, visual tools, or other advanced capabilities are unavailable, continue inline with explicit self-review or text-based alternatives. Keep original upstream commit attribution and document that local edits intentionally diverge, so future upstream refreshes are reviewed and merged rather than blindly installed. Verify both skill roots contain the same 15 names and that each `SKILL.md` and its local references are present.

## Open implementation choices

The implementer may decide the exact fallback wording per skill after checking its supporting files. Do not invent agent features; keep a capability conditional only when it adds value, and otherwise provide a concrete single-agent alternative.