# Chat, settings, and app icon design

## Intent

Make the conversation list and settings modal easier to scan, and recolor the existing dragon-and-wave app icon to a brighter sea-blue/teal with a subtle painted gradient. The redesign is for the existing desktop application and its current users.

## Goals

- Keep conversation selection, rename, delete, settings persistence, and existing settings controls unchanged.
- Give the settings modal a left category rail with one visible category at a time, while keeping its title and action footer fixed.
- Improve spacing and hierarchy in the conversation list while retaining its current actions and emerald brand palette.
- Preserve the icon silhouette and deep navy background while shifting the blue wave highlights toward bright aqua.
- Keep Vietnamese/English labels and the existing light/dark themes.

## Non-goals

- No new provider management, search, archive, or settings behavior; provider selection remains outside this modal.
- No change to session data, persistence, release configuration, or updater behavior.
- No logo redraw or new brand colors for the application UI.

## Approaches

- **A — Category navigation (selected):** Keep settings in the modal, add navigation for General, Mode Roles, Privacy & History, Updates, and Advanced, and pin the header/footer while the active content scrolls. This shortens the visible settings page and helps users jump to a group, at the cost of switching categories.
- **B — One-column groups:** Keep every settings group in one continuous scroll with clearer section cards and a fixed footer. This keeps all settings visible together but preserves the long scroll that prompted the redesign.

The user selected A. The conversation list retains its existing one-column layout and bottom action row; its visual styling is refined without changing handlers.

## Constraints and implementation calls

- Use the current React/Tailwind/Tauri stack and existing `--app-*` color variables; do not add dependencies.
- The settings category selection is local presentation state only; it must not affect settings values or save ordering.
- The existing icon PNG remains the source artwork. Apply a restrained color transform to its blue artwork, preserve transparency and silhouette, then regenerate the configured Tauri icon sizes.
- The vector file previously present in the Git index is a different multicolor mark and is intentionally not used as the source for this redesign.