# Multi-AI Chat (DEV)

See the [Headless QA guide](./docs/HEADLESS_QA.md) for automatic pull-request checks, manual QA runs, DEV tag builds, status meanings, and verification limits.

## Launch from source with a local agent

The source-launch interface is documented in [`agent-release.json`](./agent-release.json) and [`docs/AGENT-READY-SOURCE-RELEASE.md`](./docs/AGENT-READY-SOURCE-RELEASE.md). Opening this repository never executes it; use an explicit lifecycle command only after reviewing and trusting the checkout.

The source launch requires **Node.js ^22.13.0 || >=24.0.0**, pnpm/Corepack, stable Rust, and the platform prerequisites. To launch and wait for the control pane:

```sh
node scripts/agent/launch.mjs --wait --timeout-ms 600000 --json
```

Remote agents cannot display a desktop window in your local session. Docker is intentionally not supported for this native WebView application.