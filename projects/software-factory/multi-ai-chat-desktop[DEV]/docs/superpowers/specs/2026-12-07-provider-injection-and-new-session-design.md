# Provider Input Recovery and Fresh Conversation Design

## Intent

Prevent Kimi, Perplexity, and Meta AI prompt injection from failing when their page replaces or asynchronously updates the composer, and ensure a new local app conversation does not continue an old remote AI thread.

## Goals

- When the injected prompt does not match the editor, re-query the provider's current composer, retry injection at most once, and verify the prompt before allowing send.
- When a user creates a new local conversation, immediately start a fresh remote conversation in every enabled provider webview that is already open and ready.
- Default the centered provider view to its actual native AI webpage on startup and whenever the centered provider changes; retain the text transcript view as an explicit manual option.
- Use provider-specific new-conversation selectors after the existing fresh-page boot completes, and confirm the new composer/thread before considering reset successful.
- Keep unopened or temporarily unavailable providers pending; reset them before their first send. Reuse the existing in-flight reset coordination so a concurrent send waits for the same reset.
- If a new-conversation control cannot be found or verified, surface the reset failure and do not silently send into the previous thread.

## Non-goals

- Changing account authentication, provider credentials, or persistent browser profiles.
- Removing the existing manual text-transcript view.
- Replacing the existing boot-reset/readiness lifecycle or changing local conversation history behavior.
- Guaranteeing against future provider website DOM changes; selectors remain adapter-maintained integration points.

## Approaches

### Input recovery

1. **Re-query and retry once (selected):** On mismatch, resolve the live composer again and retry the existing strategy once. This handles a remounted controlled editor while retaining the existing exact-text verification and bounded failure behavior.
2. **Wait longer only:** Extend the settle timeout. This can accommodate slow updates but cannot recover when the original editor node has been replaced.
3. **Provider-specific injection strategies:** Add separate injection implementations for Kimi, Perplexity, and Meta AI. The current evidence points to a shared stale-composer recovery gap, so provider-specific strategies would add maintenance without addressing the common path.

### Fresh provider conversations

1. **Reload, then click and verify (selected):** Reuse the existing fresh boot lifecycle; once the provider page is ready, use its adapter-defined new-conversation selector and verify the resulting composer/thread. This preserves current boot isolation while fulfilling the explicit request to click the site's new-chat control.
2. **Click in the current document:** Avoid a reload, but would require resetting the injected engine's response and boot state in-place and handling SPA transitions for every provider.
3. **Navigate only to the app URL:** This is the current reset behavior and may restore the provider's last thread without activating its new-conversation control, so it does not meet the requirement.

### Centered provider view

1. **Native webpage by default (selected):** Make the actual provider webpage the initial and provider-switch view, while keeping the existing manual text-view option. This matches the request's wording about the default without removing a deliberate user choice.
2. **Remove text view entirely:** This would also remove the existing alternate transcript presentation, which the request did not explicitly ask to delete.

## Constraints and implementation calls

- Apply immediate resets to enabled providers whose webviews are loaded and whose state is ready for reset. Keep all other enabled providers pending and make the first subsequent send await a successful reset.
- Define provider-specific control selectors in adapter configuration rather than using a generic text/substring selector that could click an unrelated control.
- Preserve existing send/reset cancellation and generation checks; only clear a provider's pending reset after the click and fresh-conversation verification succeed.
- A user who manually switches to text view can keep it until they change the centered provider; that change selects the native webpage again.
- Add regression tests for a composer remount between injection and verification, retry bounds, reset timing/scope, control-not-found failure, and successful click verification.

## Verification

Run the focused injected-engine, conversation-continuity, adapter-validation, and Rust webview tests, then the project verification command if the focused checks pass.