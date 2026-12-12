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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Role-gated areas (/validador, /anunciante, /admin) use `ssr: false` + `beforeLoad: exigirPapel(...)` from src/lib/papel.ts; session lives in localStorage so SSR cannot gate.
- Signup role comes from `perfil` metadata via the `handle_new_user` trigger, limited to validador/anunciante; admin is only granted manually in user_roles.
- AI-powered admin analysis uses `createServerFn` with `requireSupabaseAuth` plus an explicit `user_roles` admin check; AI Gateway calls live in server-only helpers and return validated structured output, because route guards alone do not protect server functions.
- Social account connections use independent read-only OAuth server functions with validator-role checks, encrypted server-only tokens bound to user/provider, and atomically consumed expiring state; they never replace signup, approval or app login.
- Social OAuth redirect origins are explicitly allowlisted; update that list when domains change to prevent authorization-code redirect abuse.
- The Instagram activation screen reuses the existing social status query and separates local configuration from externally verified Meta approval; credentials alone do not prove approval or successful publication reads.
- Private evaluation post interactions are client-controlled simulations; comments, mentions and share recipients are submitted in the existing evaluation JSON, never to social APIs or other users.
- Advertiser results and AI verify the caller's advertiser role, publication ownership and existing result-release RPC before reading private evaluations with the privileged client; AI sees anonymized text and persists a per-round snapshot with an atomic processing claim to prevent concurrent billing.
