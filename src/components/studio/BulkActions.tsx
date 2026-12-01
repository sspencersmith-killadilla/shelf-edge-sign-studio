import { useState } from "react";
import { Check, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OPACS, type OpacId } from "@/lib/signage/opac";
import { bulkUpdate, type BulkChange } from "@/lib/signage/production";
import type { Arrow, SavedSign } from "@/lib/signage/types";
import { Field } from "./Field";

const sel = "w-full rounded-md border border-input bg-background px-2 py-1.5 text-sm";
export function BulkActions({ saved, selected, setSaved, clearSelection }: { saved: SavedSign[]; selected: ReadonlySet<string>; setSaved: (s: SavedSign[]) => void; clearSelection: () => void }) {
  const [scope, setScope] = useState("selected");
  const [kind, setKind] = useState<BulkChange["kind"] | "delete">("zone");
  const [zone, setZone] = useState("");
  const [arrow, setArrow] = useState<Arrow>("right");
  const [footer, setFooter] = useState(true);
  const [preset, setPreset] = useState<OpacId | "shared">("bibliocommons");
  const [address, setAddress] = useState("");
  const ids = scope === "all" && kind !== "delete" ? new Set(saved.map((s) => s.id)) : selected;
  const count = saved.filter((s) => ids.has(s.id)).length;
  const apply = () => {
    if (!count) return;
    if (kind === "delete") {
      if (!confirm(`Permanently delete ${count} selected saved signs? Export JSON first if you need a backup.`)) return;
      setSaved(saved.filter((s) => !ids.has(s.id))); clearSelection(); toast.success(`Deleted ${count} signs`); return;
    }
    const change: BulkChange = kind === "zone" ? { kind, value: zone } : kind === "arrow" ? { kind, value: arrow } : kind === "footer" ? { kind, enabled: footer } : { kind, preset, address };
    try { const next = bulkUpdate(saved, ids, change); if (!confirm(`Apply this ${kind} change to ${count} saved signs?`)) return; setSaved(next); toast.success(`Updated ${count} signs`); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Unable to update saved signs"); }
  };
  return <Field label="Bulk actions">
    <select aria-label="Bulk action" className={sel} value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}><option value="zone">Assign Zone / Floor</option><option value="arrow">Direction arrows</option><option value="footer">Footer visibility</option><option value="qr">Catalog QR links</option><option value="delete">Delete selected signs</option></select>
    {kind !== "delete" && <select aria-label="Bulk action scope" className={sel} value={scope} onChange={(e) => setScope(e.target.value)}><option value="selected">Selected signs ({selected.size})</option><option value="all">All saved signs ({saved.length})</option></select>}
    {kind === "zone" && <Input aria-label="Bulk Zone / Floor tag" placeholder="Zone / Floor tag (blank clears)" value={zone} onChange={(e) => setZone(e.target.value)} />}
    {kind === "arrow" && <select aria-label="Bulk arrow direction" className={sel} value={arrow} onChange={(e) => setArrow(e.target.value as Arrow)}><option value="none">Off</option><option value="left">← Left</option><option value="right">→ Right</option><option value="up">↑ Up</option><option value="down">↓ Down</option><option value="both">↔ Both</option></select>}
    {kind === "footer" && <select aria-label="Bulk footer visibility" className={sel} value={footer ? "on" : "off"} onChange={(e) => setFooter(e.target.value === "on")}><option value="on">On — keep original footer wording</option><option value="off">Off — retain wording for later</option></select>}
    {kind === "qr" && <><select aria-label="Bulk catalog system" className={sel} value={preset} onChange={(e) => setPreset(e.target.value as typeof preset)}><option value="shared">Same URL on every sign</option>{OPACS.map((o) => <option key={o.id} value={o.id}>{o.label} — per-sign range search</option>)}</select><Input aria-label="Bulk catalog address" placeholder={preset === "shared" ? "https://catalog.example.org/" : "catalog.example.org"} value={address} onChange={(e) => setAddress(e.target.value)} /></>}
    <Button size="sm" variant={kind === "delete" ? "destructive" : "outline"} disabled={!count || (kind === "qr" && !address.trim())} onClick={apply} className="w-full">{kind === "delete" ? <Trash2 /> : <Check />}{kind === "delete" ? "Delete" : "Apply to"} {count} signs</Button>
  </Field>;
}