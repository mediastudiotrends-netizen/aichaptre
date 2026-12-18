<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Parent lock is device-local and account-scoped (src/lib/parent-lock.ts): PBKDF2 hash and verified WebAuthn credential in localStorage; unlock exists only for the mounted parent-page visit, so another account or a return visit cannot inherit access.
- Translations: base languages in src/lib/i18n.tsx, extra languages and newer keys in src/lib/i18n-more.ts; missing keys fall back to English.
- Guest mode uses anonymous Cloud sign-in; signing up while a guest upgrades the same account via updateUser so progress is kept.
- Image policy uses shared deterministic checks plus fail-closed server semantic moderation before generation; authenticate callers so anonymous outside requests cannot spend app credits.
- Parent WebAuthn stores only credential ID and SPKI public key locally and verifies signature, challenge, origin, RP hash and user presence/verification; never claim the website can select a biometric modality or identify the parent.
- Additional locale dictionaries live in src/lib/i18n-added.ts and security copy in src/lib/i18n-security.ts; keep existing locales intact when adding a language.
