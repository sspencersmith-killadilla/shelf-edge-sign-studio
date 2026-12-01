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

- Signs render in CSS inches (96px/in) via `SignRenderer`; exports scale with `exportPixelRatio` for 300 DPI so preview and output match.
- Sign sizes are stored in inches internally; centimeters are converted only at the UI edge (`toUnit`/`fromUnit` in size.ts) so exports stay exact.
- Studio itself stays client-side; only optional branch sharing uses Lovable Cloud (libraries, library_members, shared_signs with member-scoped RLS; create/join via security-definer RPCs) so the app keeps working signed-out.
- QR/braille overlays are placed by measuring [data-txt] text rects in SignRenderer and calling placeOverlays; mark any new sign text with data-txt so placement and preflight see it.
- Docs: user manual lives in docs/USER_MANUAL.md and is rendered at /manual via ?raw import, so one file stays the source of truth; after editing it, rerun `python3 scripts/build-manual-pdf.py` to refresh public/downloads/user-manual.pdf.
- Keep built-in icon IDs, labels, categories, search keywords, and SVG components in the shared signage icon catalog so the picker and print renderer use the same symbols and saved IDs remain compatible.
- Free-form elements live in cfg.elements (inches, x0/y0 base) and reuse cfg.layout by id for move/rotate/scale/curve/hide, so all editing tools work on them unchanged.
- Per-text font/color overrides live in cfg.layout[part].font/color (template text) or element.font/color (custom text), applied after template styles so palette changes never wipe them.
- Text box size overrides live in cfg.layout[part].bw/bh (inches; width wraps, height is a minimum), applied to template and custom text alike; for custom text bw overrides element.w.
- Open Book templates share one SVG renderer and style-only BOOK_THEMES applied by applyTemplate; wording and dimensions are preserved, and ranges split on "|" or center as a single block so content and style remain independent.
- Production helpers (tiling, hardware zones, style sync, manifest) live in src/lib/signage/production.ts, shelflist splitting in shelflist.ts, catalog URLs in opac.ts; the Tools tab only wires them up so the logic stays unit-tested.
- Batch filters and bulk mutations use shared production helpers and shared controls in Tools/Saved; this keeps selected/all behavior consistent and testable without changing local persistence.
- Growth targets use measured item capacity when supplied, otherwise display estimated reserve alongside equal-item splitting; this avoids pretending percentages alone measure physical shelf capacity.
- Production packets reuse the existing print-shop PDF renderer and run preflight on every included sign, with all warnings and original wording in a browser-generated ZIP; this preserves export geometry and avoids implying fabrication-ready Braille.
- Hardware overlays are preview-only (cfg.hardware); preflight flags text under them instead of auto-moving content, so layouts never shift unexpectedly.
- Collection presets and templates carry a group for categorized pickers; applyCollection changes only collection wording and icon, applyTemplate changes only layout/theme, and sizePresetPatch changes only dimensions so these choices do not overwrite one another. Keep the legacy strip template ID for saved-sign compatibility; shelf-strip dimensions belong in SIZE_PRESETS.
