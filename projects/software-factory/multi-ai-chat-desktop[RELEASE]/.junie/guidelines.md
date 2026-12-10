# Junie Project Guidelines

- Read `AI_CONTEXT.md` and the repository's root `AGENTS.md` before project work; follow the user's instructions and project constraints.
- When a task matches a skill description, read the complete `.junie/skills/<skill-name>/SKILL.md` and apply it only within its stated scope. Do not rely on provider-specific commands or tools that are unavailable in this Junie session.
- `.junie/skills` contains Junie's mirror of the shared skills. The canonical source is `.agents/skills`; after editing it, run `pnpm skills:sync-junie` to refresh the Junie copies.
- Use `docs/agent-skills/README.md` to understand why the Tauri and Rust skills are included and the E2E skills are not.
- If a skill depends on a missing reference, runtime, integration, or capability, state the limitation and use a safe documented fallback; do not install or assume it is available.