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

## Project rules (ETE analyses app)

- Result compliance status is computed in the database (`set_result_status` trigger using `evaluate_result_status`); `src/lib/compliance.ts` mirrors it for live form colors — change both together so UI and stored status never disagree.
- Limits live on `parameters` with optional per-point overrides on `point_parameters`; points with `evaluate_compliance = false` always store `sem_limite`. Editing limits re-triggers status recomputation automatically.
- Removal efficiency uses the `entrada` and `saida` point roles and monthly/period averages (`src/lib/efficiency.ts`); "X mg/L ou Y%" license rules go through `dischargeRule`.
- Read access is team-scoped via `is_team_member(auth.uid())` (any row in `user_roles`); writes to configuration are admin-only, collections/results are writable by their author or an admin.
- Dashboards read the flat `v_results` view (security_invoker) through `fetchResults`, which pages past the 1000-row API limit.
- History import follows the "Banco de Dados" sheet columns and matches points/parameters by code, name or `aliases`.
- Pure business rules are covered in `src/lib/ete.test.ts`; keep tests in sync when rules change.
