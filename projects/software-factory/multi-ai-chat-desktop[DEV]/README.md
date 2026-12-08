# MultiAIChat

**English** · Tiếng Việt (switch in Settings)

Ask once. Let the AI services you enable answer, review, challenge, and refine one another. The catalog includes Meta AI, ChatGPT, Claude, Gemini, Grok, DeepSeek, Qwen, Microsoft Copilot, Kimi, Perplexity, Google AI Studio, NotebookLM, and SciSpace. Meta AI is enabled by default and Claude is the default standby. MultiAIChat-LongLou is a Tauri 2 workflow hub, not a row of unrelated chat windows.

> **Factory project:** This source is managed at `projects/software-factory/multi-ai-chat-desktop-v2/`. See [project state](PROJECT_STATE.md) and [agent context](AI_CONTEXT.md).

[**Visit the official website →**](https://ted-h-com.github.io/multi-ai-chat-desktop/) · [GitHub Releases](https://github.com/IamLongLou/Dev_Forge-/releases) · MIT · no API keys · no analytics

> This app automates provider web pages you already use. Provider UI changes can temporarily break an adapter, and automated use may be subject to each provider's terms. Use only accounts and content you are authorized to use. The app never bypasses login, subscription, age, rate-limit, or security checks.

> The eight newer provider integrations have initial selector sets and still need live login/send/response smoke tests. NotebookLM requires an existing notebook with sources; SciSpace's authenticated Agent/Chat composer also needs a live smoke test.

> **Project status:** six presets, five underlying workflow modes, and snapshot/replay tools remain feature-frozen. The interface uses Light and Dark themes with bundled provider marks. ChatGPT and Claude compatibility repairs, safer reply delivery, and security maintenance are included in this desktop update.

## Install first

The updater-enabled `v1.9.9-beta.2` build is currently a Draft Release and is not publicly downloadable. After reviewing and publishing it, download the installers from the [**MultiAIChat Desktop Releases page**](https://github.com/IamLongLou/Dev_Forge-/releases).

| Platform | Download | First-launch note |
|---|---|---|
| **Windows 10/11 x64** | `x64-setup.exe` | Artifacts are unsigned, so SmartScreen may warn. WebView2 is normally present; the installer can fetch it when missing. |
| **macOS Apple Silicon** | `aarch64.dmg` | Ad-hoc signed, not Apple-notarized. No Intel build is published. Follow the steps below on first launch. |
| **Linux x86_64** | `.AppImage` | Run `chmod +x Multi-AI*.AppImage`. Ubuntu 22.04 / Debian 12 or newer is recommended. |

Open each provider pane once and sign in on the provider's real page. Credentials and cookies stay in that provider's isolated local WebView profile; MultiAIChat-LongLou never asks for your password.

Complete guest, email/mobile, or Facebook/Instagram sign-in **in the Meta pane** when required. A login in another browser cannot return to the isolated app profile.

### macOS first launch

1. Remove any old `v1.0.0` copy. Open the current DMG and drag the app to **Applications**.
2. Try to open the app once.
3. Within about one hour, open **System Settings → Privacy & Security**, scroll to **Security**, choose **Open Anyway**, and confirm.

The ad-hoc signature protects bundle integrity and avoids the false “app is damaged” result seen in `v1.0.0`; only Developer ID signing plus notarization could remove this exception. Managed Macs may prohibit it.

Installed Windows, macOS, and Linux apps check for signed updates when they start. When one is available, choose **Update now** or **Later**; the updater downloads and installs the signed package, then restarts the app. A new build becomes available only after its GitHub Release is published; the release workflow then updates this app's dedicated manifest, separate from other projects in the monorepo. The first updater-enabled build must be installed manually; portable Windows copies, if distributed separately, remain manual-update only.

## What's new in v1.9.9-beta.2

- **In-app updates for installed builds.** Windows NSIS, Apple Silicon macOS, and Linux installations can check GitHub Releases, show an update prompt, and install a signed updater package after the user chooses **Update now**. **Later** postpones the update until the next check.
- **Update signing.** Tauri verifies update packages with a dedicated public key. This does not replace Windows Authenticode signing or Apple Developer ID notarization; first-launch security warnings may still appear.

## What's new in v1.9.8

- **Keep the ChatGPT answer** A valid captured reply no longer becomes a false send-confirmation error when the matching user-message node is missing. Historical replies and prompt echoes remain excluded.
- **Read Claude reply bodies** Claude adapter v5 recognizes the CDS assistant reply layout and retains the older selectors. Signed-in compatibility still needs a live retest.
- **Protect the next turn** Delayed acknowledgements and callbacks from an older turn or reloaded page no longer consume or stop the next reply.
- **Maintain privacy and dependencies** Diagnostic API-key fields are redacted, vulnerable dependencies are refreshed, and update checks use the current repository.

Install the desktop update to receive the engine and bridge repairs; refreshing adapters alone is insufficient. Windows and Apple Silicon launch/login retests remain pending.

[v1.9.8 release notes](https://github.com/TED-H-com/multi-ai-chat-desktop/releases/tag/v1.9.8)

## What's new in v1.9.6

- **ChatGPT's Chat/Work layout.** Some ChatGPT accounts now get a newer page layout without the markers the app used to follow a conversation. The app now confirms the send from your message bubble, reads only the final answer, and waits for the answer's action row before finishing. Controls on your own message never count as a finished answer.
- **Signed-out Grok shows Sign in.** Anonymous grok.com shows Sign in / Sign up as links and keeps its send button, so the pane used to say Ready. It now shows Sign in, both on the homepage and on Grok's sign-up paywall after a send.
- **ChatGPT's newer composer.** ChatGPT's ProseMirror composer is recognized for input and Ready.
- **A replaced page fails the step.** A step waiting on a provider now fails when that provider's page is replaced mid-turn, instead of silently waiting out the timeout. Detection is a new bootId. The prompt is not re-sent to the replacement page, because a re-send could double-send if the original send had landed.
- **Composer fill is measured.** Advisory `STATUS_REPORT` fields `fill`, `fillChars`, and `fillMs` carry character counts only. Prompt text never goes into the payload or the event log.
- **ChatGPT replies reach the app.** When ChatGPT replaces your message with a collapsed turn, the anchor that capture was pinned to leaves the page. Capture now keeps the adopted anchor, ignores a detached one, and can read a reply with no anchor once generation has been seen. A reply finished on screen no longer waits out the step timeout.
- **Meta send and receive confirmed.** A Windows run on v1.9.3 completed two roundtable speeches through Meta AI. Stop, new-session reset, and profile persistence are still unverified.
- **Meta login is recognized.** A visible, editable composer counts as logged in, even if a login button or inert placeholder is still on the page.
- **Meta login stays in the pane.** Facebook and Instagram sign-in complete inside the app. A login in another browser cannot return to the isolated Meta profile.
- **Grok Heavy resume timers.** If Grok restores its stop control and continues generating without changing the intermediate answer, stale quiet timers are cancelled and the app waits for generation to finish again.
- **Selectable AI services.** Enable at least two services from the twelve-provider catalog. Meta AI is enabled by default; Claude is the default standby. Choose the active connections used in every workflow: Debate, Consult, and Coding include extra selections as contributors, while Roundtable and Brainstorm give every selected AI a turn in each round.
- **Portrait and diagnostics.** Meta AI has its own portrait. Event log and debug bundle label it Meta AI without storing prompts or replies.

Read the [release notes](https://github.com/TED-H-com/multi-ai-chat-desktop/releases/tag/v1.9.6).

## Desktop or browser extension?

| | **Desktop (this project)** | [**Browser extension**](https://ted-h-com.github.io/multi-ai-chat/) |
|---|---|---|
| Best for | Complete guided workflows, focused live-provider view, local sessions, snapshots/replay, and local text files | Lightweight use inside Chrome with existing provider tabs |
| Runtime | Tauri app with one isolated local profile per provider | Chrome Side Panel plus normal browser tabs |
| Install | Windows, Apple Silicon macOS, or Linux release | [Chrome Web Store](https://chromewebstore.google.com/detail/multi-ai-chat/nomhpmmhkmolkmpkjfeainjoifkipdah), with automatic approved updates |
| Shared core | Zero API keys, real signed-in provider pages, and multi-provider collaboration | Zero API keys, real signed-in provider pages, and multi-provider collaboration |

Choose Desktop when you want a dedicated workspace and the full local workflow toolset. Choose the extension when you prefer to remain entirely inside Chrome.

## What the desktop edition includes

- **One question, coordinated answers.** Send to selected providers in parallel or let a structured workflow pass results between assigned roles.
- **Reliable background automation.** Provider panes keep working when not focused; rejected back-to-back sends retry once and permanent failures surface clearly.
- **Conversation-first workspace.** The transcript can expand across the window, while provider chips keep the live page and current reading position easy to identify.
- **Six presets, five stable modes.** Free, Debate, Consult, Coding, Roundtable, and the additional Brainstorm preset built on the frozen workflow runtime.
- **Configurable roles.** Four-role defaults assign Meta AI, ChatGPT, Gemini, and Grok once each. Sequential roles may reuse a provider; roles that run in parallel must remain distinct.
- **Provider selection.** Checkboxes enable or disable catalog services; one enabled service remains on standby. Profiles stay saved, while targets and roles repair to active providers.
- **Local continuity.** Start a clean conversation or reopen up to 30 locally stored transcripts. Restored follow-ups receive bounded context from that same session only.
- **Readable, faithful output.** Safe semantic Markdown supports headings, nested lists, links, quotes, fenced code, and scrollable tables while preserving math source. Image-only ChatGPT responses can also complete.
- **Reproducible work.** Opt-in snapshots with frozen privacy tiers, replay, checkpoints, Markdown export, provider diagnostics, and a 2,000-event deduplicated in-memory log remain available.
- **English and Vietnamese interface.** Switch between English and Tiếng Việt in Settings. Auto response language follows an explicit request, then the current question and conversation, using the selected interface language only as fallback.
- **Agent-ready source launch.** Local agents can use explicit lifecycle commands to audit prerequisites and launch the source app without building an installer.

## Workflows

| Preset | Flow | Good for |
|---|---|---|
| **Free** | Selected providers answer in parallel | Fast comparison and image prompts |
| **Debate** | Selected AIs fill Pro → Con → Judge → Synthesis; others contribute first | Stress-testing a decision or argument |
| **Consult** | Two independent answers plus other selected AIs → Review → Final answer | Research and second opinions |
| **Coding** | Selected AIs fill the eight core steps; others contribute to planning | Structured software planning and review |
| **Roundtable** | 5 rounds × every selected AI | Slow, adversarial convergence on difficult questions |
| **Brainstorm** | 12 rounds × every selected AI across five phases | Full-context ideation, a balanced portfolio, and concrete experiments |

Choose the participating connections with the provider chips below the workflow cards. Structured workflows preflight every selected participant; if one is unavailable, the app identifies it and lets you open/login, change the selection, or choose another mode before running. Consult requires at least two selected AIs. Standard structured workflows stop on a persistent provider error. Brainstorm instead pauses for an explicit Retry, Skip, or Cancel choice.

Brainstorm is intentionally heavy: it runs 12 turns per selected AI, so more participants increase both total contributions and run time. The default four-AI selection produces 48 contributions and takes roughly **45 to 90 minutes**; ensure every selected provider session is authenticated. Its recovery path has automated coverage; v1.9.6 does not add a new real-account ChatGPT↔Grok slow-handoff check.

After a workflow finishes, continue from the bottom composer to keep the same app conversation. Choose **New conversation** for clean session context.

## Privacy and security

- No API keys, Multi-AI Chat account, telemetry, analytics, or conversation backend.
- Prompts go directly to the provider pages you select. Provider services still receive and process them under their own policies.
- Each provider's cookies and browser profile remain under local app data and are never copied into snapshots or diagnostics.
- Remote provider webviews are untrusted and receive **zero Tauri permissions**. Only the bundled local control pane can call app commands.
- Optional adapter updates are data-only JSON, schema-validated, and cannot expand the provider/login/SSO URL scopes bundled with the app.
- Snapshots are opt-in and local, with the shipped `metadata-only`, `hashes`, `prompt-text`, and `full-local` privacy tiers. There is no automatic full-conversation upload or sharing channel. The updater checks public release metadata and downloads signed packages; it does not send conversations or provider credentials.
- Debug bundles, Markdown exports, and share/publish actions run only after an explicit user action. Adapter diagnostics exclude page text, input values, cookies, storage, URL queries, and fragments.

Report vulnerabilities privately through [SECURITY.md](./SECURITY.md); never put cookies, tokens, account data, conversations, provider HTML, or local profile files in a public issue. Provider automation regressions can use the **Adapter broken** issue form after you review the in-app diagnostic preview.

## Known limits and verification status

- Provider sites can change without notice. A DOM or login-flow change may temporarily break automatic input, send, or completion detection until an adapter update ships.
- Provider accounts, subscriptions, quotas, regional availability, terms, and security challenges still apply. The app neither automates nor bypasses them. Claude requires an authenticated account; Gemini may require system-browser guidance for a Google `/sorry` block; Grok challenges must be solved manually in its pane.
- **Windows x64** has verified packaged launch evidence, but artifacts are unsigned and can trigger SmartScreen.
- **macOS Apple Silicon** is partially verified. The DMG is ad-hoc signed and not notarized; an earlier real-device report opened the app and logged into ChatGPT, Claude, and Gemini, while Grok remained on Cloudflare. Current Grok recovery still needs a live Apple Silicon retest. There is no Intel artifact.
- **Linux x86_64** packaging is CI-verified only; there is no current maintainer real-device launch report.
- The v1.9.6 changes have automated coverage only and have not been retested live. No Chat/Work account was available, and no signed-in Grok page was captured live, so the next live check is a Chat/Work account sending one prompt automatically and a signed-in Grok pane staying Ready. Installed apps pick up the Grok and ChatGPT adapter updates through the adapter update (at startup and every six hours) since 2026-09-30, but the ChatGPT Chat/Work engine changes need v1.9.6. A provider engine that goes silent or wedges while its page is never replaced still waits out the 10-minute inactivity window and the 60-minute absolute cap. Meta stays on `inputStrategy: "default"`. Meta stop, new-session reset, and profile persistence remain unverified, and Grok Heavy was not exercised. Prior Windows packaged-launch evidence, the earlier Apple Silicon ChatGPT/Claude/Gemini login report (Grok remained on Cloudflare), and Linux CI-only packaging remain the current record. There is no new Windows, macOS, or Linux launch check for v1.9.6.
- Meta AI guest, email/mobile, or Facebook/Instagram sign-in must finish in the Meta pane. A login in another browser cannot return to the app.
- Snapshots/replay/checkpoints are compatibility-maintained in their shipped form. The updater is for installed Windows and macOS builds; portable Windows copies remain manual-update only. Beyond the experimental Meta AI standby, there is no marketplace, graph editor, further provider expansion, new persistence schema, embedded terminal agent, telemetry roadmap, or Developer ID/notarization program planned for this feature-frozen edition.

See the evidence-based [compatibility matrix](./docs/COMPATIBILITY.md). CI and automated tests are never presented as proof that a live provider account or real desktop device was exercised.

## Launch from source with a local agent

Opening or cloning this repository never executes it. Source launch runs only after an explicit lifecycle command and executes the trusted checkout, JavaScript dependency lifecycle scripts, and Rust build scripts/procedural macros, so review the repository first.

The source-launch interface is platform-neutral and documented in [`docs/AGENT-READY-SOURCE-RELEASE.md`](./docs/AGENT-READY-SOURCE-RELEASE.md) and [`agent-release.json`](./agent-release.json). It can be followed by a local agent with shell access:

The lifecycle commands may install only locked project dependencies, build generated code, and start `tauri dev` with the isolated DEV configuration and updater disabled. They never install/remove host toolchains or global packages, change `PATH` or security settings, build a release installer, read provider credentials, upload receipts, or roll back host changes. Remote/cloud agents cannot display the GUI on your computer. There is intentionally no Docker lane.

Common prerequisites are **Node.js ^22.13.0 || >=24.0.0**, pnpm/Corepack, stable Rust, and the [Tauri 2 platform prerequisites](https://v2.tauri.app/start/prerequisites/). The first Rust build can take several minutes. The versioned contract is in [`agent-release.json`](./agent-release.json) and [`docs/AGENT-READY-SOURCE-RELEASE.md`](./docs/AGENT-READY-SOURCE-RELEASE.md).

## Development

The control pane architecture is divided into three primary modules. See the [API Reference](./docs/API_REFERENCE.md) for detailed specifications, parameter types, and developer usage examples. Examples in the API reference assume a module running directly under `src/`.

### 1. Host API (`src/host`)
The `host` module provides a secure, typed proxy bridging the React frontend to the Tauri backend. It is the **only** module authorized to call `invoke` and `listen`.
- Controls webview lifecycles (create, destroy, show, hide, dock).
- Dispatches raw commands directly to providers (e.g., `host.provider.send`, `host.provider.fill`, `host.provider.newSession`).
- Reads configuration from the local `settings.json` via Tauri.

### 2. Automation Bridge (`src/bridge`)
The `bridge` module manages the internal message bus and asynchronous communication with isolated provider webviews.
- Ingests native `document.title` events (lightweight STATUS_REPORT hints).
- Executes polling mechanisms (`startBridgePull`) to retrieve authoritative payloads via callbacks (`RESPONSE_CHUNK` and `RESPONSE_DONE`).
- Distributes internal React state updates securely, stripping any embedded policies to protect downstream prompts.

### 3. Workflow Engine (`src/workflow`)
The `workflow` module orchestrates all multi-provider interactions through `runWorkflow` and its underlying graph-based executor.
- Enforces strict sequential or parallel dependency chains (Free, Debate, Consult, Coding, Roundtable, Brainstorm).
- Injects standard human-confirm checkpoints (`FILL_DRAFT`) between automated turns.
- Generates and writes `ExecutionSnapshot` records to disk for the Replay timeline and diagnostics bundle.

```sh
corepack enable # only if pnpm is unavailable
pnpm install --frozen-lockfile
pnpm verify
pnpm tauri:dev
```

Useful lifecycle checks:

```sh
node scripts/agent/doctor.mjs --json
node scripts/agent/launch.mjs --dry-run --json
node scripts/agent/launch.mjs --wait --timeout-ms 600000 --json
node scripts/agent/status.mjs --json --lines 80
node scripts/agent/stop.mjs --json
```

Only the current run's identity-verified `[MAC_AGENT] READY control-pane` marker means the source app is ready. Runtime state and before/after audit receipts stay in ignored `.agent-runtime/` and are not uploaded automatically. `pnpm tauri build` creates packages for the current platform.

Read the [specification](./docs/SPEC.md), [architecture](./docs/ARCHITECTURE.md), [release guide](./docs/RELEASE.md), [source-launch contract](./docs/AGENT-READY-SOURCE-RELEASE.md), and [contributing guide](./CONTRIBUTING.md) before changing behavior. Adapter changes must preserve schema and URL boundaries.

## Project and credits

MultiAIChat-LongLou is MIT-licensed software created by **Ted Huang / TED-H** ([TED@TED-H.com](mailto:TED@TED-H.com), [ted-h.com](https://ted-h.com)) and sponsored by [AI-Sister.com](https://ai-sister.com).

Contributor thanks:

- [Rumi-3653](https://github.com/Rumi-3653) contributed the ChatGPT v7 logged-out detector repair in [#78](https://github.com/TED-H-com/multi-ai-chat-desktop/pull/78).
- [George Ku (`@ufgeorge`)](https://github.com/ufgeorge) reported the provider-limit Brainstorm interruption in [#80](https://github.com/TED-H-com/multi-ai-chat-desktop/issues/80), leading to the v1.8.6 recovery flow.
- [Dave Tseng (`@DaveTseng2019`)](https://github.com/DaveTseng2019) contributed the `v1.3.1` overlay reliability fix; detailed reproductions and proposals in [#10](https://github.com/TED-H-com/multi-ai-chat-desktop/pull/10), [#11](https://github.com/TED-H-com/multi-ai-chat-desktop/pull/11), and [#12](https://github.com/TED-H-com/multi-ai-chat-desktop/pull/12); serializer regression tests in [#14](https://github.com/TED-H-com/multi-ai-chat-desktop/pull/14); Grok challenge and expanded-focus work in [#39](https://github.com/TED-H-com/multi-ai-chat-desktop/pull/39) and [#40](https://github.com/TED-H-com/multi-ai-chat-desktop/pull/40); and the full-width transcript with scroll-linked provider focus in [#51](https://github.com/TED-H-com/multi-ai-chat-desktop/pull/51).
- [CE Lin (`@ChingEnLin`)](https://github.com/ChingEnLin) provided the provider-status report in [#41](https://github.com/TED-H-com/multi-ai-chat-desktop/issues/41) and contributed ChatGPT, Gemini, and Grok adapter repairs in [#42](https://github.com/TED-H-com/multi-ai-chat-desktop/pull/42).
- Windows and macOS users shared reproducible reports and sanitized debug logs that improved first-launch packaging, provider automation, session continuity, and release verification.

Issues and pull requests are welcome within the frozen maintenance scope. Please use [GitHub Issues](https://github.com/TED-H-com/multi-ai-chat-desktop/issues) for reproducible non-security bugs and maintenance questions.