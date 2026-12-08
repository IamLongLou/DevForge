# Portable Agent Tool Guidance

Use this reference with the shared Superpowers skills in any assistant, including Junie.

## Discover and apply skills

- Treat each folder's `SKILL.md` as the skill entry point; match its `name` and `description` to the current task.
- Junie discovers project skills from `.junie/skills/<skill-name>/SKILL.md`. Other assistants may use `.agents/skills`; this repository keeps the same skill content in both locations.
- A `superpowers:<skill-name>` mention identifies another skill. It is not a command to type unless the current assistant explicitly provides that command.
- Follow user instructions and the current project's instructions before optional skill defaults.

## Check capabilities before using them

- Use only tools shown as available in the current assistant session. Never invent tool names, agent identifiers, slash commands, environment variables, or browser controls.
- Delegation, subagents, independent review, MCP, browser interaction, and persistent background processes are optional. If one is unavailable, use the relevant single-agent or text-only fallback in the skill and say when a review was not independent.
- Translate shell examples to the shell actually available. Do not run Bash syntax in PowerShell or assume a launcher exists.
- Keep costs explicit: do not call a paid model API, install a paid service, or switch to a paid model unless the user specifically authorizes it. Do not infer model prices or availability.
- Never claim a tool or verification ran unless it actually ran and returned evidence.

## Portable fallbacks

| Optional capability | Fallback |
|---|---|
| Subagent dispatch | Work sequentially in the current context; keep focused notes and review the result yourself. |
| Independent code reviewer | Run the listed checks, inspect the diff against the plan, and disclose that the review was self-review. |
| Browser or visual companion | Show a text sketch, table, or diagram; do not start a server unless the user agrees and the current environment can run it safely. |
| MCP or provider-specific tool | Use an available documented alternative, or explain what is unavailable and stop before claiming completion. |
| Background process support | Run in the foreground when practical; otherwise skip the optional workflow rather than assuming it will persist. |