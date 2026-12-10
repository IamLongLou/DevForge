# Agent Instructions

- Read `AI_CONTEXT.md` before working in this repository and follow its project constraints together with the user's current instructions.
- Use the project's Agent Skills only when the task matches their `description`. Check `.agents/skills/<skill-name>/SKILL.md` and read the complete file before applying it; do not assume every client discovers skills automatically.
- Use provider-neutral skill instructions. Treat slash commands, MCP integrations, subagents, and other optional tools as unavailable unless the current client actually provides them; use the documented fallback when it does not.
- `.agents/skills` is the canonical shared source. Junie's corresponding copies live under `.junie/skills`; edit the canonical source and run `pnpm skills:sync-junie` instead of editing generated Junie copies directly.
- Read `docs/agent-skills/README.md` for the curated Tauri/Rust skills and why the E2E skills were reviewed but intentionally not installed.