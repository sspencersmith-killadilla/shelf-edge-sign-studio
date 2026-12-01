import { useState } from "react";
import { Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TEMPLATES } from "@/lib/signage/presets";
import { matchesBatch, syncStyle, type BatchFilter } from "@/lib/signage/production";
import type { SavedSign, SignConfig } from "@/lib/signage/types";
import { Field } from "./Field";

const selectClass = "w-full rounded-md border border-input bg-background px-2 py-1.5 text-sm";
export function BatchStyleSync({ cfg, saved, setSaved }: { cfg: SignConfig; saved: SavedSign[]; setSaved: (s: SavedSign[]) => void }) {
  const [filter, setFilter] = useState<BatchFilter>({ kind: "all", value: "" });
  const matches = saved.filter((s) => matchesBatch(s, filter));
  return <Field label="Batch style sync">
    <select aria-label="Style sync scope" className={selectClass} value={filter.kind} onChange={(e) => setFilter({ kind: e.target.value as BatchFilter["kind"], value: e.target.value === "template" ? cfg.template : "" })}>
      <option value="all">All saved signs</option><option value="zone">Zone / Floor tag</option><option value="aisle">Aisle prefix</option><option value="template">Template</option>
    </select>
    {filter.kind === "template" ? <select aria-label="Style sync template" className={selectClass} value={filter.value} onChange={(e) => setFilter({ ...filter, value: e.target.value })}>{TEMPLATES.map((t) => <option value={t.id} key={t.id}>{t.name}</option>)}</select> : filter.kind !== "all" && <Input aria-label="Style sync filter" placeholder={filter.kind === "zone" ? "Exact Zone / Floor tag" : "Aisle prefix, e.g. ANF"} value={filter.value} onChange={(e) => setFilter({ ...filter, value: e.target.value })} />}
    <Button size="sm" variant="outline" className="w-full" disabled={!matches.length} onClick={() => {
      if (!confirm(`Apply the current sign's style to ${matches.length} matching saved signs? Their titles, ranges, aisles, arrows, icons, sizes and QR codes stay unchanged.`)) return;
      setSaved(saved.map((s) => matchesBatch(s, filter) ? { ...s, config: syncStyle(cfg, s.config), savedAt: Date.now() } : s));
      toast.success(`Restyled ${matches.length} signs`);
    }}><Wand2 /> Sync style to {matches.length} signs</Button>
  </Field>;
}