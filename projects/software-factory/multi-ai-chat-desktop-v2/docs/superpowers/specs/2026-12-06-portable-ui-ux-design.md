# Portable UI/UX Skill — Design

## Intent

Prepare the existing `evondev/evondevKit` `ui-ux` skill for inclusion in DevForge's shared Agent Skills library. It must remain usable across coding agents and common operating systems, rather than relying on Junie, a particular skill installer, or tools that may not be available in a session.

## Goals

- Preserve the skill's UI design, review, and verification workflows.
- Keep the existing Bash project audit as an optional helper and provide a manual audit/search fallback for sessions without Bash.
- Make all script use capability-aware; never require a particular shell, browser, or agent tool.
- Keep browser probing as an optional enhancement; do not require Playwright, install packages, download browsers, or claim a visual check was completed when it was not.
- Remove provider/installer-specific update behavior and make the shared DevForge copy carry clear upstream provenance, license attribution, and verification limits.

## Non-goals and anti-goals

- Do not rewrite the skill's UI/UX methodology or remove useful design and accessibility guidance.
- Do not add a Junie-only or other provider-specific adapter.
- Do not add runtime dependencies, run network update checks, or install tools as part of using the skill.
- Do not claim compatibility has been behavior-tested on every agent or operating system.
- Do not push or commit unrelated pre-existing changes.

## Constraints

- Source skill: `.agents/skills/ui-ux`; intended shared library destination: `Dev_Forge-work/Favorites/Agent-Skills/frontend/ui-ux`.
- Preserve the upstream license and attribution for `evondev/evondevKit`.
- The main repository and the DevForge checkout contain existing staged or uncommitted changes; edits must remain scoped to the skill and the related DevForge catalog/provenance files.
- Automated browser measurement depends on a working Node.js + Playwright + browser setup, which cannot be assumed across agents.

## Approaches

1. Keep the existing Bash audit as an optional helper, use a manual fallback when Bash is unavailable, and keep the browser probe optional when its dependencies already exist. **Selected** because it preserves useful existing checks without adding another runner or requiring tools to be installed.
2. Add platform-specific automation for more shells. Rejected because maintaining another runner adds complexity beyond preparing a portable skill.

## Design

Update the shared skill instructions and checklist so agents first use capabilities actually available in their session. Run `audit.sh` only when Bash is available; otherwise inspect the same project signals manually and report the audit as manual. Remove the automatic GitHub version check and its installer-specific update command. Keep `probe.mjs` for sessions that already have a compatible Node/Playwright/browser setup; if not, use an available browser/screenshot capability or the documented manual viewport checklist, and explicitly report any visual checks that could not be completed. Never install dependencies or browsers for the skill.

After updating the source, copy the portable skill to DevForge's shared `frontend` group and update its catalog, README, provenance, and license records to describe a multi-agent skill. Verify the portable instructions consistently provide Bash/manual audit options and optional browser verification without installation steps; compare source and destination content when the destination exists. The final notes must state which operating systems/runners were actually tested and that agent-wide behavior was not independently tested.