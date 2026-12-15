# Supabase conversation backup for RELEASE

The RELEASE desktop app can back up conversation history to the Supabase project configured in the app. Local history remains primary. Backup is opt-in, cloud rows are not deleted when a conversation is removed locally, and restore merges by conversation ID while keeping the newest local/cloud version. The app keeps the latest 30 local conversations; restore writes only the newest 30 to local history, while older backups remain in Supabase until deleted from the database or the Supabase account is removed.

## Configure the Supabase project

1. In Supabase, open **SQL Editor**, create a query, paste `docs/supabase-conversation-backup.sql`, and run it. It creates `conversation_backups`, enables RLS, and grants authenticated users access only to their own rows. There is intentionally no client delete policy.
2. In **Authentication → Sign In / Providers**, enable **Email**. Configure email confirmation according to your preference; if enabled, users must confirm their email before signing in.
3. Use the project's **Project URL** and **Publishable key** (or legacy `anon` key). The app defaults to the project URL configured for this release. The publishable key is supplied at build time as `VITE_SUPABASE_PUBLISHABLE_KEY`; `VITE_SUPABASE_URL` can override the default URL. If no key is bundled, it can be entered in **Settings → Privacy & history** on each installation.
4. For a local release build, put `VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key` in `multi-ai-chat-desktop[RELEASE]/.env.production.local` before packaging. This file is ignored by Git. For GitHub Actions releases, add a repository Actions variable named `VITE_SUPABASE_PUBLISHABLE_KEY` under **Settings → Secrets and variables → Actions → Variables**; the release workflow passes it to every platform build and fails early if it is missing. Users then only need their own email/password. A publishable key is designed to be public and will be included in the app; access control must come from RLS and authenticated policies. Never bundle a `service_role` or secret key.

## Use the RELEASE app

1. Open **Settings → Privacy & history**, verify the project URL, enter the publishable/anon key if it was not bundled, and choose **Save project settings**.
2. Create an account or sign in with email/password. Confirm the email first if the project requires it.
3. Read the disclosure and enable automatic backup to upload current and future conversations. Use **Back up now** to trigger an immediate upload or **Restore from cloud** on another installation signed into the same account.
4. Verify rows in **Table Editor → conversation_backups**. Automatic one-way backup runs while the app is open and resumes queued uploads after connectivity returns or the app restarts. Restoring is manual; it does not continuously download changes from other devices.

## Data and security notes

- Only a publishable/anon key belongs in the desktop app. The client sends the user's access token; database access is restricted by RLS to `auth.uid() = user_id`.
- Conversation JSON is readable by the Supabase project owner and is not end-to-end encrypted. Do not enable backup for content you do not want stored there.
- Account passwords are sent only to Supabase Auth over HTTPS and are not stored by the app. Session tokens and the retry outbox are stored in the local WebView storage.
- The Supabase Free plan has quotas and can change. It is not unlimited storage; keep an independent JSON/export backup for important data.
- Deleting a Supabase auth user cascades and deletes that user's cloud backups. Local deletion does not delete cloud rows.
