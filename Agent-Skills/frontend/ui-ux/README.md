# UI/UX skill

Portable, shared-agent adaptation of the `ui-ux` skill for app interfaces. The skill is designed to work with common coding agents and operating systems without requiring a specific agent, installer, or paid service.

## Provenance and license

- Upstream: [`evondev/evondevKit`](https://github.com/evondev/evondevKit), pinned at commit `5a892ceac93d1bb286391663eb01cbd011706886`.
- Version: `0.9.3`.
- License: MIT. The upstream copyright and complete license are preserved in [`LICENSE`](./LICENSE).
- Adapted source: the shared `ui-ux` skill in the Multi-AI Chat Desktop project; ghi chú tiếp nhận chi tiết không nằm trong bản xuất tinh gọn này.

## Optional tools and limits

- `scripts/audit.sh` is optional; when Bash is unavailable, perform the audit manually using the IDE or agent's search/read capabilities.
- `scripts/probe.mjs` is optional and requires Node.js, Playwright, and a working browser already available in the environment. A browser/screenshot capability may be used instead; do not install tools just for this skill.
- Network update checks, installer-specific commands, and upstream plugin-maintenance scripts are not part of this shared copy.
- No independent behavior test on a DevForge task or across multiple agent providers has been run. Report when browser rendering could not be checked.