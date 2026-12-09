---
name: tauri-plugin-integration
description: Use when adding, updating, removing, or reviewing a Tauri 2 plugin in this desktop application, including Rust registration, optional frontend bindings, or capability permissions.
license: MIT
---

# Tauri Plugin Integration

Use this skill for integrating Tauri plugins into this application, not for authoring or publishing reusable plugin crates. Follow the actual project configuration and the documentation for the exact plugin version; plugin setup details can differ across Tauri releases.

## Before changing a plugin

1. Read `AI_CONTEXT.md` and inspect `src-tauri/Cargo.toml`, `package.json`, `src-tauri/src/lib.rs`, `src-tauri/capabilities/`, and the relevant Tauri configuration.
2. Confirm that a plugin is necessary. A one-off application operation may fit an existing Tauri command better; do not add a dependency just because a plugin exists.
3. Check the plugin's Tauri compatibility, supported platforms, permission identifiers, and frontend API in version-matched official documentation. Do not rely on an unpinned ecosystem list or assume APIs are unchanged.
4. Preserve the versions and conventions already used by the project. Ask before adding or installing dependencies when the task does not authorize it.

## Integrate only the parts the application uses

- Add the Rust crate only when the native plugin is required; register it once using the documented Tauri 2 API and the existing builder/setup pattern.
- Add `@tauri-apps/plugin-*` frontend bindings only if frontend code will call that plugin's JavaScript API. A backend-only integration does not automatically need an npm package.
- Add or change capability permissions only for the webview labels that need them. Grant the narrowest command/permission set; restrict filesystem paths, URLs, and shell commands whenever the plugin supports scoping.
- Keep provider webviews at zero Tauri permissions, as required by `AI_CONTEXT.md`. Do not broaden the `main` capability to make a plugin work in every webview.
- Check the plugin's platform support. Use `#[cfg(desktop)]` or another documented guard only when the plugin or API is unavailable on a build target the application supports; do not cargo-cult the attribute.
- For updater changes, follow the signing, platform, release, and key-handling constraints in `AI_CONTEXT.md`. Never expose, print, or commit a signing key.

## Verify the integration

- Review the resulting dependency, registration, frontend imports (if any), capability scope, and configuration as one change; compilation alone does not prove a permission is correct.
- Run focused checks appropriate to the touched surface, such as `cargo check --manifest-path src-tauri/Cargo.toml` for Rust integration and the project checks in `package.json` for frontend/configuration changes. Use additional tests or platform builds only when relevant and available.
- Report checks that could not be run. Do not install tools, add permissions, or weaken security constraints just to make a check pass.