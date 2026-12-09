# Release Ritual

> Project status: **feature-frozen**. Later releases are reserved for provider compatibility, security, build-breakage, and release-critical fixes.

Releases are tag-driven. Push a `multi-ai-chat-desktop-v*` version tag; the active monorepo
workflow at `.github/workflows/multi-ai-chat-release.yml` builds the v2 project and creates a
**draft** GitHub Release with the artifacts attached. You review the draft and click **Publish
release** when ready. The pipeline never creates version tags and never auto-publishes.

Example:

```sh
git tag -a multi-ai-chat-desktop-v1.9.9-beta.5 -m "MultiAIChat Desktop v1.9.9-beta.5"
git push origin multi-ai-chat-desktop-v1.9.9-beta.5
```

Then wait for the macOS, Windows, and Linux jobs, open the draft Release on GitHub, verify the
NSIS `.exe`, macOS `.dmg` and updater bundle, and Linux `.AppImage`, then click **Publish release**.
Publishing triggers a separate job that copies `latest.json` to the app-specific
`multi-ai-chat-desktop-updates` release in `DevForge`; unrelated monorepo releases cannot change
this app's update channel. Apps built with the former `Dev_Forge-` endpoint do not migrate
automatically: users must download and install the first `DevForge` release manually once.
Subsequent updates use the `DevForge` updater feed. To scrap a build, delete the draft and its tag.
Nothing is available to the updater until you publish.

## Version From Tag

The root monorepo workflow runs only for `multi-ai-chat-desktop-v*` tags. The version in the tag
must match `package.json`, `src-tauri/tauri.conf.json`, and `src-tauri/Cargo.toml`. CI verifies the
code, builds Tauri updater artifacts for Windows NSIS, macOS DMG, and Linux AppImage, then creates a
draft Release with signed assets and `latest.json`. The workflow under the v2 project's nested
`.github` directory is not executed by GitHub Actions in this monorepo. The versioned draft is not
published automatically.

Each version tag produces a Draft Release with Windows, Apple Silicon and Intel macOS, and Linux
updater artifacts. Drafts are not available to the updater until a maintainer reviews and publishes
them. The first release on the `DevForge` feed must be installed manually by users whose installed
app still checks the former feed; subsequent published builds can update it.

## What CI Produces

- Windows: NSIS setup `.exe` and signed updater bundle.
- Linux: `.AppImage`.
- macOS: ad-hoc-signed `.dmg` plus `.app.tar.gz` and `.sig` updater artifacts; CI mounts the DMG and strictly verifies the embedded `.app` signature.

The Tauri updater prompts installed users at startup and installs only packages signed by the
configured updater key. Portable Windows builds, if produced separately, remain manual-update only.
A Draft Release is not visible to the updater; publish the release after reviewing the artifacts.
The release-published workflow copies its `latest.json` to the dedicated per-project manifest
release.

## Updater signing setup

Before pushing a release tag, configure the repository Actions secret
`TAURI_SIGNING_PRIVATE_KEY` in `IamLongLou/DevForge`. It must contain the private key matching the
public key in `src-tauri/tauri.conf.json`. The workflow fails before bundling if the secret is
empty. Never commit or expose the private key; it is not available in this checkout for inspection.

## User Notes

- Updater signatures verify update integrity but do not provide OS publisher identity. Windows artifacts are unsigned for now, so SmartScreen may warn; users can choose More info -> Run anyway only when they trust the source.
- Windows portable builds require the Microsoft Edge WebView2 Evergreen Runtime.
- macOS artifacts use Tauri's ad-hoc signing identity but are not notarized. After one launch attempt, users open System Settings -> Privacy & Security -> Security -> Open Anyway. The option is normally available for about one hour. `v1.0.0` must not be redistributed because it was emitted without a bundle signature.

## Final Verification

- Run `pnpm verify` (including `pnpm agent:verify`), Rust tests, `cargo fmt -- --check`, and `cargo clippy --all-targets -- -D warnings`.
- Validate `agent-release.json` against its schema, confirm both Skill bodies remain synchronized and explicit-only, and inspect `node scripts/agent/launch.mjs --dry-run --json` for zero writes. The source lane never installs host prerequisites or builds release artifacts.
- Confirm the default capability targets only `webviews:["main"]`, has no `windows` or `remote` entry, and the packaged control pane still supports update checks and export under the production CSP.
- Confirm remote adapter tests permit selector/timing changes inside bundled URL scopes and reject provider/login/match/SSO expansion.
- Update [`docs/COMPATIBILITY.md`](./COMPATIBILITY.md) with only evidence actually observed. CI packaging is not an end-user launch result.
- Before publishing, smoke-test Windows artifacts. On Apple Silicon, confirm first launch plus all four provider logins; specifically require Grok to leave Cloudflare verification with the release candidate. Linux remains CI-only until a real-device report is recorded.

## Distribution and updater policy

- The final identifier is `com.tedh.multiaichat`.
- The updater endpoint is the `latest.json` asset on the `multi-ai-chat-desktop-updates` release in `IamLongLou/DevForge`. The app checks at startup and lets the user install a signed update now or later; the versioned release must be published before its manifest is promoted to the updater feed.
- The repository tag also carries the Agent-Ready Source Release manifest and Skills, but they launch only `tauri dev` from a trusted checkout. They are not a packaged artifact, container, updater, or host-tool installer. See [`AGENT-READY-SOURCE-RELEASE.md`](./AGENT-READY-SOURCE-RELEASE.md).
- Windows Authenticode signing, macOS Developer ID/notarization, and a separate package-manager distribution program remain out of scope. Ad-hoc macOS signing is a required packaging-integrity baseline, not an identity/notarization program.
- Every release tag must pass `pnpm verify`, cross-platform `cargo clippy -- -D warnings`, and the three-platform bundle workflow before its draft is published.
