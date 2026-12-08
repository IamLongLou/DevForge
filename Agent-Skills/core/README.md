# Portable software-development process skills

This group contains 15 portable process skills adapted for use across local AI coding assistants. It is a maintained fork, not a claim that the upstream skills were behavior-tested on DevForge.

## Provenance and license

- Upstream: [`obra/superpowers`](https://github.com/obra/superpowers), commit `22f0b463e7a5e579904dd6211a520321035526f7`.
- License: MIT; the upstream copyright and full license notice are preserved in [`LICENSE`](./LICENSE).
- Adapted source: the shared `.agents/skills` fork in the Multi-AI Chat Desktop project, with portability changes for free and single-agent assistants, especially Junie.
- Ghi chú tiếp nhận và giới hạn kiểm chứng chi tiết không nằm trong bản xuất tinh gọn này.

The included skills are `brainstorming`, `diagnosing-superpowers`, `dispatching-parallel-agents`, `executing-plans`, `finishing-a-development-branch`, `receiving-code-review`, `requesting-code-review`, `subagent-driven-development`, `systematic-debugging`, `test-driven-development`, `using-git-worktrees`, `using-superpowers`, `verification-before-completion`, `writing-plans`, and `writing-skills`.

Provider-specific tool guides are not included. Optional delegation, browser, shell, or other capabilities must be checked before use; each portable workflow falls back when an assistant does not provide them. These skills do not grant permission to execute commands, access secrets, or bypass project approval requirements.