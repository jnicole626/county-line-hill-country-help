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

- Pricing lives only in `src/lib/pricing.ts` (pure, shared by browser and server); the server recomputes every quote from the submitted scope so a browser can't set its own price.
- Booking requests are validated with `src/lib/booking-schema.ts` and saved by the `submitBooking` server function into `booking_requests` + the private `job-photos` bucket; the table has no visitor policies, so only server code writes or reads it.
- Business contact details (phone, hours, nav) come from `src/lib/site.ts`; never hard-code them in components.
- Gallery projects and their before/after images are listed in `src/lib/gallery.ts`; pages read from there.
- Brand colors are oklch tokens in `src/styles.css` (`forest`, `pine`, `cream`, `tan`, `amber`, `gold`, `char`); components use those utilities, never raw hex.
