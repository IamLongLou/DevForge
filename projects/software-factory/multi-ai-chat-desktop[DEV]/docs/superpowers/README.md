# Project Superpowers Skills

This project uses the 15 skills from `obra/superpowers` pinned in
`skills-lock.json` at upstream commit `22f0b463e7a5e579904dd6211a520321035526f7`.
The installed copies have intentional local edits to remove required
provider-specific commands and add capability-aware fallbacks for free and
single-agent assistants, especially Junie.

## Skill locations

- `.agents/skills` is the shared source used by assistants that support the
  Agent Skills convention.
- `.junie/skills` is the Junie-discoverable mirror of those same 15 skills.
- `ui-ux` is maintained separately from this Superpowers set and is not copied
  by the Junie sync command.

After changing a Superpowers skill in `.agents/skills`, run
`pnpm skills:sync-junie` to refresh the Junie mirror. The sync reads the
`obra/superpowers` entries from `skills-lock.json`, copies complete skill
folders including references and scripts, and leaves unrelated Junie skills
untouched. It recreates only those 15 destination folders, so edit the shared
source rather than customizing the generated copies under `.junie/skills`;
stale files within a synchronized Superpowers folder are removed.

## Upstream updates

`skills-lock.json` records the upstream source commit and hashes for the
original installed snapshot. Because these project copies are intentionally
adapted, those hashes describe the upstream baseline, not the current local
content. Treat the local copies as a maintained project fork: do not run an
automatic upstream update that overwrites them. When refreshing from upstream,
compare against the recorded commit, review the changed files, preserve these
portability edits, and then update provenance metadata deliberately.

## Portability rules

The shared skills keep their core workflows but do not assume any particular
model, paid API, slash command, browser, MCP integration, shell, or subagent.
Optional capabilities are used only when the current assistant actually
provides them; otherwise the skill's single-agent, text-only, or shell-aware
fallback applies. Never claim a capability or test was used without evidence.

Some upstream provider-specific reference files remain for provenance. They
are marked legacy and are not linked from the portable workflows; use the
agent-neutral references instead.