import { useState } from "react";
import { toast } from "sonner";
import { Grid2x2, FileCode2, QrCode, Upload, ClipboardList, FileSpreadsheet, FlaskConical, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { SavedSign, SignConfig } from "@/lib/signage/types";
import { HARDWARE } from "@/lib/signage/production";
import { OPACS, opacUrl, type OpacId } from "@/lib/signage/opac";
import { cascadeEnd, parseShelflist, spanLabel, splitShelflist, validateSpans, type Span } from "@/lib/signage/shelflist";
import { SAMPLE_SHELFLIST } from "@/lib/signage/samples";
import { BatchStyleSync } from "./BatchStyleSync";
import { Field, Seg } from "./Field";
import type { Tools } from "./Sidebar";

const sel = "w-full rounded-md border border-input bg-background px-2 py-1.5 text-sm";
const OPAC_KEY = "signage-studio:opac";

export function ToolsPanel({ cfg, set, saved, setSaved, tools }: { cfg: SignConfig; set: (p: Partial<SignConfig>) => void; saved: SavedSign[]; setSaved: (s: SavedSign[]) => void; tools: Tools }) {
  const [sheet, setSheet] = useState<"letter" | "tabloid">("letter");
  const [overlap, setOverlap] = useState(0.5);
  const stored = (() => { try { return JSON.parse(localStorage.getItem(OPAC_KEY) ?? "null") as { id: OpacId; domain: string } | null; } catch { return null; } })();
  const [opac, setOpac] = useState<OpacId>(stored?.id ?? "bibliocommons");
  const [domain, setDomain] = useState(stored?.domain ?? "");
  const [query, setQuery] = useState("");
  const [panels, setPanels] = useState(6);
  const [targetFill, setTargetFill] = useState(100);
  const [bayCapacity, setBayCapacity] = useState(0);
  const [items, setItems] = useState<{ call: string; count: number }[] | null>(null);
  const [spans, setSpans] = useState<Span[]>([]);
  const [aisle, setAisle] = useState("AISLE");
  const hw = HARDWARE.find((h) => h.id === (cfg.hardware ?? "none"));
  const url = opacUrl(opac, domain, query || cfg.range.split("\n")[0] || "");
  const targetItems = bayCapacity > 0 ? bayCapacity * targetFill / 100 : undefined;
  const warnings = validateSpans(spans, panels, targetItems);
  const rebalance = (rows: { call: string; count: number }[], n = panels, fill = targetFill, capacity = bayCapacity) => setSpans(splitShelflist(rows, n, { targetFill: fill, bayCapacity: capacity }));
  const loadShelf = (text: string) => { const it = parseShelflist(text); setItems(it); rebalance(it); toast.success(`Read ${it.length} rows`); };

  const readShelf = (f?: File) => {
    if (!f) return;
    f.text().then(loadShelf)
      .catch((e: Error) => toast.error(e.message));
  };
  const createSigns = () => {
    if (warnings.length && !confirm(`There are ${warnings.length} range or capacity warnings. Create signs anyway? Review the bay warnings before printing.`)) return;
    const now = Date.now();
    const signs: SavedSign[] = spans.map((s, i) => { const c: SignConfig = { ...cfg, range: spanLabel(s), aisle: `${aisle} ${String(i + 1).padStart(2, "0")}`.trim() }; return { id: `shift-${now}-${i}`, name: `${cfg.title.split("\n")[0]} ${c.range}`, savedAt: now, config: c }; });
    setSaved([...saved, ...signs]); toast.success(`Added ${signs.length} signs to Saved`);
  };

  return (<>
    <Field label="Print on office paper (tiling)">
      <Seg value={sheet} options={[{ v: "letter", l: 'Letter 8.5×11"' }, { v: "tabloid", l: 'Tabloid 11×17"' }]} onChange={setSheet} />
      <label className="flex items-center gap-2 text-xs">Overlap for gluing <Input type="number" step={0.125} min={0.25} max={1} value={overlap} onChange={(e) => setOverlap(Math.min(1, Math.max(0.25, Number(e.target.value) || 0.5)))} className="h-8 w-20" /> in</label>
      <Button size="sm" variant="outline" className="w-full" disabled={tools.busy} onClick={() => tools.tilePdf(sheet, overlap)}><Grid2x2 /> Download tiled PDF</Button>
      <p className="text-xs text-muted-foreground">Splits this sign across several sheets with numbered tiles, corner marks and dashed overlap lines to line up.</p>
    </Field>

    <Field label="Mounting hardware">
      <select aria-label="Mounting hardware" className={sel} value={cfg.hardware ?? "none"} onChange={(e) => set({ hardware: e.target.value })}>
        {HARDWARE.map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}
      </select>
      {hw?.note && <p className="text-xs text-muted-foreground">{hw.note} The red striped area on the preview is hidden once mounted; the print check flags text under it. Measure your holders, since sizes vary.</p>}
    </Field>

    <Field label="Vector export">
      <Button size="sm" variant="outline" className="w-full" onClick={tools.exportSvg}><FileCode2 /> Download SVG</Button>
      <p className="text-xs text-muted-foreground">Keeps text as text and scales without blur in browsers. Some design apps import it as an embedded web page; use the PDF if yours does.</p>
    </Field>

    <Field label="Catalog QR code">
      <select aria-label="Catalog system" className={sel} value={opac} onChange={(e) => setOpac(e.target.value as OpacId)}>{OPACS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
      <Input aria-label="Catalog address" placeholder={OPACS.find((o) => o.id === opac)?.hint} value={domain} onChange={(e) => setDomain(e.target.value)} />
      <Input aria-label="Search for" placeholder={`Search for (default: ${cfg.range.split("\n")[0]})`} value={query} onChange={(e) => setQuery(e.target.value)} />
      {url && <p className="break-all text-xs text-muted-foreground">{url}</p>}
      <Button size="sm" variant="outline" className="w-full" disabled={!url} onClick={() => { set({ qr: url }); localStorage.setItem(OPAC_KEY, JSON.stringify({ id: opac, domain })); toast.success("QR code now links to your catalog"); }}><QrCode /> Use this link on the sign</Button>
    </Field>

    <Field label="Shift helper (shelflist splitter)">
      <p className="text-xs text-muted-foreground">Upload a shelflist export with a "call number" column (and an optional "items" count). It sorts and splits it into evenly filled panels.</p>
      <label className="flex items-center gap-2 text-xs">Panels <Input aria-label="Shift panels" type="number" min={1} max={200} value={panels} onChange={(e) => { const n = Math.min(200, Math.max(1, Math.floor(Number(e.target.value) || 1))); setPanels(n); if (items) rebalance(items, n); }} className="h-8 w-20" /></label>
      <label className="block text-xs">Target fill: {targetFill}% · {100 - targetFill}% growth room<input aria-label="Target fill percentage" type="range" min={50} max={100} step={5} value={targetFill} className="mt-1 w-full" onChange={(e) => { const fill = Number(e.target.value); setTargetFill(fill); if (items) rebalance(items, panels, fill); }} /></label>
      <label className="flex items-center gap-2 text-xs">Full bay capacity (items)<Input aria-label="Full bay capacity" type="number" min={0} step={1} placeholder="Auto" value={bayCapacity || ""} onChange={(e) => { const capacity = Math.max(0, Math.floor(Number(e.target.value) || 0)); setBayCapacity(capacity); if (items) rebalance(items, panels, targetFill, capacity); }} className="h-8 w-20" /></label>
      <Button size="sm" variant="outline" className="w-full" onClick={() => loadShelf(SAMPLE_SHELFLIST)}><FlaskConical /> Load sample shelflist CSV</Button>
      <Button size="sm" variant="outline" className="w-full" asChild><label><Upload /> Upload shelflist CSV<input type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { readShelf(e.target.files?.[0]); e.target.value = ""; }} /></label></Button>
      {spans.length > 0 && (<div className="space-y-1.5">
        <div className="grid grid-cols-[1.5rem_minmax(0,1fr)_minmax(0,1fr)_3rem] gap-1 text-[11px] font-medium text-muted-foreground"><span>#</span><span>Starts</span><span>Ends</span><span className="text-right">Items</span></div>
        {spans.map((s, i) => (
          <div key={i} className="grid grid-cols-[1.5rem_minmax(0,1fr)_minmax(0,1fr)_3rem] items-center gap-1 text-xs">
            <span>{i + 1}</span>
            <Input aria-label={`Panel ${i + 1} start`} className="h-7 px-1.5 text-xs" value={s.start} onChange={(e) => setSpans(i === 0 ? spans.map((x, j) => j === 0 ? { ...x, start: e.target.value } : x) : cascadeEnd(spans, i - 1, e.target.value))} />
            <Input aria-label={`Panel ${i + 1} end`} className="h-7 px-1.5 text-xs" value={s.end} onChange={(e) => setSpans(cascadeEnd(spans, i, e.target.value))} />
            <span className="text-right tabular-nums text-muted-foreground">{s.count}</span>
             {warnings.filter((w) => w.bay === i + 1).map((w) => <p role="alert" key={w.message} className="col-span-4 text-destructive">{w.message}</p>)}
             {targetFill < 100 && <span className="col-span-4 text-muted-foreground">{bayCapacity ? `Capacity ${bayCapacity}; reserve ${Math.round(bayCapacity * (100 - targetFill) / 100)} items` : `Estimated capacity ${Math.ceil(s.count / (targetFill / 100))}; reserve ${Math.ceil(s.count / (targetFill / 100)) - s.count} items`}</span>}
          </div>))}
        <p className="text-xs text-muted-foreground">Changing where a panel ends moves the next panel's start to match, so no shelf is skipped.</p>
         {warnings.filter((w) => w.bay > spans.length).map((w) => <p role="alert" key={w.message} className="text-xs text-destructive">{w.message}</p>)}
         <p className="text-xs text-muted-foreground">Counts come from the original split; edited boundaries need a shelf check. Without a full bay capacity, growth room estimates capacity only and keeps equal-item ranges.</p>
        <label className="flex items-center gap-2 text-xs">Aisle label <Input value={aisle} onChange={(e) => setAisle(e.target.value)} className="h-8" /></label>
        <Button size="sm" className="w-full" onClick={createSigns}>Create {spans.length} signs in Saved</Button>
      </div>)}
    </Field>

    <BatchStyleSync cfg={cfg} saved={saved} setSaved={setSaved} />

    <Field label="Audit & print shop">
      <Button size="sm" variant="outline" className="w-full" disabled={tools.busy} onClick={tools.productionPacket}><Package /> Export Production Packet</Button>
      <Button size="sm" variant="outline" className="w-full" disabled={!saved.length || tools.busy} onClick={tools.auditPdf}><ClipboardList /> Aisle audit sheet (6 per page)</Button>
      <Button size="sm" variant="outline" className="w-full" disabled={!saved.length} onClick={tools.exportManifest}><FileSpreadsheet /> Print-shop manifest (CSV)</Button>
      <p className="text-xs text-muted-foreground">Both use your saved signs in order. The manifest lists file names, sizes, aisles, substrate and finish for the print shop.</p>
    </Field>
  </>);
}
