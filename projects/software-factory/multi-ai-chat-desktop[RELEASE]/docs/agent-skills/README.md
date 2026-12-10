# Agent skills used by this project

Project-level guidance points agents to the skill tree supported by their host. `.agents/skills` is the canonical shared source; `.junie/skills` contains Junie-discoverable copies. Use the matching `SKILL.md` only when its description fits the task. If a client does not auto-discover skills, read the corresponding file manually. No repository setting can guarantee automatic loading by every AI client.

## Curated domain skills

| Skill | Use for | Source |
|---|---|---|
| `tauri-plugin-integration` | Adding, updating, removing, or reviewing a Tauri 2 plugin in this application; permissions and optional frontend APIs | `agents-inc/skills`, pinned in [`agents-inc/SOURCE.md`](../third-party/skills/agents-inc/SOURCE.md) |
| `rust-quality` | Writing or reviewing Rust in `src-tauri`, focused on Rust-specific correctness and maintainability | `BeautifulRust`, pinned in [`beautifulrust/SOURCE.md`](../third-party/skills/beautifulrust/SOURCE.md) |

The Rust authoring and review entrypoints were merged because they share the same domain rules. The merged skill avoids re-stating generic test-driven development, debugging, and review procedures already covered by `test-driven-development`, `systematic-debugging`, `requesting-code-review`, `receiving-code-review`, and `verification-before-completion`.

## Reviewed but not installed

- `e2e-debugger`, `e2e-reviewer`, and `playwright-test-generator` are not installed: this repository has Vitest but no Playwright/Cypress configuration or E2E suite. Their upstream snapshots also depend on omitted references/scripts or provider-specific agents. Re-evaluate only if the project adopts a matching E2E stack; do not install a runner just to make these skills applicable.

## Maintenance

- Edit canonical skills in `.agents/skills`, then run `pnpm skills:sync-junie` to refresh their `.junie/skills` mirrors.
- The sync command owns the locked Superpowers destinations and the two curated skill destinations only; unrelated skill folders are preserved.
- Upstream commits, source entrypoints, and required MIT license texts are recorded under `docs/third-party/skills/`.
- Skills are guidance, not proof of behavior: validate applicable code changes with project checks and report what actually ran.