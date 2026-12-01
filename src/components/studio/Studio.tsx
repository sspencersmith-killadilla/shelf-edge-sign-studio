import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Download, FileText, Printer, PanelLeftClose, PanelLeftOpen, Maximize, ScanLine, Library } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import type { SavedSign, SignConfig } from "@/lib/signage/types";
import { DEFAULT_CONFIG } from "@/lib/signage/presets";
import { SIGN_ICONS } from "@/lib/signage/icons";
import { FONTS, ensureFont } from "@/lib/signage/fonts";
import { CSS_PX_PER_IN, exportPixelRatio, fmtSize, type Unit } from "@/lib/signage/size";
import { loadBrand, loadSaved, persistSaved } from "@/lib/signage/storage";
import { Undo2, Redo2, Languages, X, BookOpen } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { LANGS, LangContext, translate, type Lang } from "@/lib/signage/i18n";
import { SignRenderer } from "./SignRenderer";
import { CURVABLE, CUSTOM_LABELS, customLabel, newCustomElement, type CustomElement, type CustomKind, ELEMENT_LABELS, moveElement, partsForTemplate, setElementHidden, type ElementLayout } from "@/lib/signage/layout";
import { Grid3x3, RotateCcw, Trash2 } from "lucide-react";
import { runPreflight, type Issue } from "@/lib/signage/preflight";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ClipboardCheck, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { bestTiling, hardwareZones, manifestCsv, fileNameFor, handoffSummary } from "@/lib/signage/production";
import { TextStyleControls, CUSTOM_FONT_BASE } from "./TextStyle";
import { TEXT_FIELDS, isTextPart } from "@/lib/signage/layout";

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function Studio() {
  const [cfg, setCfgRaw] = useState<SignConfig>(DEFAULT_CONFIG);
  const hist = useRef<{ past: SignConfig[]; future: SignConfig[]; t: number }>({ past: [], future: [], t: 0 });
  const setCfg = useCallback((u: SignConfig | ((c: SignConfig) => SignConfig)) => setCfgRaw((c) => {
    const n = typeof u === "function" ? u(c) : u; const h = hist.current; const now = Date.now();
    if (now - h.t > 500) { h.past = [...h.past.slice(-49), c]; } h.t = now; h.future = []; return n;
  }), []);
  const undo = useCallback(() => setCfgRaw((c) => { const h = hist.current; const p = h.past.pop(); if (!p) return c; h.future.push(c); h.t = 0; return p; }), []);
  const redo = useCallback(() => setCfgRaw((c) => { const h = hist.current; const f = h.future.pop(); if (!f) return c; h.past.push(c); h.t = 0; return f; }), []);
  const [lang, setLangState] = useState<Lang>("en");
  const setLang = (l: Lang) => { setLangState(l); localStorage.setItem("signage-studio:lang", l); };
  const t = (s: string) => translate(lang, s);
  const [tour, setTour] = useState<number | null>(null);
  const endTour = () => { setTour(null); localStorage.setItem("signage-studio:toured", "1"); };
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<number | null>(null);
  const [unit, setUnitState] = useState<Unit>("in");
  const setUnit = (u: Unit) => { setUnitState(u); localStorage.setItem("signage-studio:unit", u); };
  const [saved, setSavedState] = useState<SavedSign[]>([]);
  const [open, setOpen] = useState(true);
  const [guides, setGuides] = useState(true);
  const [zoom, setZoom] = useState(0.3);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState<string | null>(null);
  const [packetOpen, setPacketOpen] = useState(false);
  const [packetScope, setPacketScope] = useState<"saved" | "current">("saved");
  const viewRef = useRef<HTMLDivElement>(null);
  const signRef = useRef<HTMLDivElement>(null);
  const W = cfg.width * CSS_PX_PER_IN, H = cfg.height * CSS_PX_PER_IN;

  useEffect(() => {
    FONTS.forEach(ensureFont); setSavedState(loadSaved());
    const b = loadBrand(); if (b) setCfgRaw((c) => ({ ...c, header: b.header, footer: b.footer }));
    if (localStorage.getItem("signage-studio:unit") === "cm") setUnitState("cm");
    const l = localStorage.getItem("signage-studio:lang"); if (l === "es" || l === "fr") setLangState(l);
    if (!localStorage.getItem("signage-studio:toured")) setTour(0);
    if (window.innerWidth < 900) setOpen(false);
  }, []);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement; if (t.closest("input, textarea, [contenteditable]")) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); }
    };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  }, [undo, redo]);
  const set = useCallback((p: Partial<SignConfig>) => setCfg((c) => ({ ...c, ...p })), []);
  const setSaved = (s: SavedSign[]) => { setSavedState(s); persistSaved(s); };

  const fit = useCallback(() => {
    const el = viewRef.current; if (!el) return;
    const z = Math.min((el.clientWidth - 80) / W, (el.clientHeight - 80) / H);
    setZoom(z);
    setOffset({ x: (el.clientWidth - W * z) / 2, y: (el.clientHeight - H * z) / 2 });
  }, [W, H]);
  useLayoutEffect(() => { fit(); }, [fit, open]);
  useEffect(() => { const h = () => fit(); window.addEventListener("resize", h); return () => window.removeEventListener("resize", h); }, [fit]);

  const zoomTo = (next: number, px?: number, py?: number) => {
    const el = viewRef.current; if (!el) return;
    const n = clamp(next, 0.05, 3);
    const cx = px ?? el.clientWidth / 2, cy = py ?? el.clientHeight / 2;
    setZoom((z) => { const k = n / z; setOffset((o) => ({ x: cx - (cx - o.x) * k, y: cy - (cy - o.y) * k })); return n; });
  };
  const wheelRef = useRef<(e: WheelEvent) => void>(() => {});
  wheelRef.current = (e) => {
    const el = viewRef.current!; const r = el.getBoundingClientRect();
    if (e.ctrlKey || e.metaKey || true) {
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
      if (e.ctrlKey || e.metaKey) zoomTo(zoom * Math.exp(-dy * 0.01), e.clientX - r.left, e.clientY - r.top);
      else setOffset((o) => ({ x: o.x - e.deltaX, y: o.y - dy }));
    }
  };
  useEffect(() => {
    const el = viewRef.current; if (!el) return;
    const h = (e: WheelEvent) => { e.preventDefault(); wheelRef.current(e); };
    el.addEventListener("wheel", h, { passive: false });
    return () => el.removeEventListener("wheel", h);
  }, []);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const elDrag = useRef<{ n: string; sx: number; sy: number; ox: number; oy: number; m: boolean } | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const lastTap = useRef<{ n: string; t: number } | null>(null);
  const grid = cfg.grid ?? 0.125;
  const hiddenParts = Object.entries(cfg.layout ?? {}).filter(([, l]) => l.hidden);
  const setEl = (n: string, p: Partial<ElementLayout>) => setCfg((c) => ({ ...c, layout: { ...c.layout, [n]: { x: 0, y: 0, ...c.layout?.[n], ...p } } }));
  const lbl = (n: string) => ELEMENT_LABELS[n] ?? customLabel(cfg.elements, n) ?? n;
  const selCustom = cfg.elements?.find((e) => e.id === sel);
  const addCustom = (k: CustomKind) => { const id = `el-${Date.now().toString(36)}`; setCfg((c) => ({ ...c, elements: [...(c.elements ?? []), newCustomElement(k, id, c.width, c.height, k === "text" ? c.palette.text : c.palette.primary)] })); setSel(id); };
  const patchCustom = (id: string, p: Partial<CustomElement>) => setCfg((c) => ({ ...c, elements: (c.elements ?? []).map((e) => (e.id === id ? { ...e, ...p } : e)) }));
  const deleteCustom = (id: string) => { setCfg((c) => { const l = { ...c.layout }; delete l[id]; return { ...c, layout: l, elements: (c.elements ?? []).filter((e) => e.id !== id) }; }); setSel(null); };
  const startBlank = () => { setCfg((c) => ({ ...c, template: "blank", elements: [], layout: {}, image: null, qr: "", braille: false })); setSel(null); };
  const resetEl = (n: string) => setCfg((c) => { const l = { ...c.layout }; delete l[n]; return { ...c, layout: l }; });

  const render = async () => {
    const node = signRef.current; if (!node) throw new Error("no sign");
    await document.fonts.ready;
    const { toPng } = await import("html-to-image");
    const r = exportPixelRatio(cfg.width, cfg.height);
    if (r.capped) toast.message(`Large sign: exporting at ${r.dpi} DPI to stay within browser limits.`);
    const url = await toPng(node, { pixelRatio: r.ratio, width: W, height: H, cacheBust: true });
    return url;
  };
  const fileBase = (cfg.title || "sign").toLowerCase().replace(/[^a-z0-9]+/g, "-") + `-${cfg.width}x${cfg.height}in`;
  const exportPng = async () => {
    setBusy("png");
    try { const url = await render(); const a = document.createElement("a"); a.href = url; a.download = `${fileBase}.png`; a.click(); toast.success("PNG exported"); }
    catch (e) { console.error(e); toast.error("Export failed. Try again or remove the background image."); } finally { setBusy(null); }
  };
  const exportPdf = async () => {
    setBusy("pdf");
    try {
      const url = await render();
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({ unit: "in", format: [cfg.width, cfg.height], orientation: cfg.width > cfg.height ? "landscape" : "portrait" });
      pdf.addImage(url, "PNG", 0, 0, cfg.width, cfg.height, undefined, "FAST");
      pdf.save(`${fileBase}.pdf`); toast.success("PDF exported");
    } catch (e) { console.error(e); toast.error("PDF export failed."); } finally { setBusy(null); }
  };
  const pdfFrom = async (list: SignConfig[], name: string, shop = false, packetSigns?: SavedSign[]) => {
    if (!list.length) return;
    setBusy("all"); const t = toast.loading(`Rendering ${list.length} page${list.length === 1 ? "" : "s"}…`);
    const host = document.createElement("div"); host.style.cssText = "position:fixed;left:-100000px;top:0;";
    document.body.appendChild(host);
    const { createRoot } = await import("react-dom/client"); const { flushSync } = await import("react-dom");
    try {
      const { toPng } = await import("html-to-image"); const { jsPDF } = await import("jspdf");
      let pdf: InstanceType<typeof jsPDF> | null = null;
      const packetWarnings: string[] = [];
      const BL = 0.125, MK = 0.375; // bleed, crop-mark margin (inches)
      for (const [i, c] of list.entries()) {
        ensureFont(c.headingFont); ensureFont(c.bodyFont);
        const el = document.createElement("div"); host.appendChild(el);
        const root = createRoot(el); flushSync(() => root.render(<SignRenderer cfg={c} />));
        await document.fonts.ready;
        if (packetSigns) {
          const node = el.firstElementChild;
          if (!(node instanceof HTMLElement)) throw new Error("Sign did not render");
          const issues = await runPreflight(node, c);
          packetWarnings.push(...issues.map((issue) => `Page ${i + 1} (${packetSigns[i]?.name ?? c.title}): ${issue.title} — ${issue.detail}`));
        }
        const r = exportPixelRatio(c.width, c.height);
        const url = await toPng(el.firstElementChild as HTMLElement, { pixelRatio: r.ratio, width: c.width * CSS_PX_PER_IN, height: c.height * CSS_PX_PER_IN });
        const off = shop ? BL + MK : 0;
        const pw = c.width + off * 2, ph = c.height + off * 2;
        const o = pw > ph ? "landscape" : "portrait";
        if (!pdf) pdf = new jsPDF({ unit: "in", format: [pw, ph], orientation: o }); else pdf.addPage([pw, ph], o);
        if (shop) { pdf.setFillColor(c.palette.background); pdf.rect(MK, MK, c.width + BL * 2, c.height + BL * 2, "F"); }
        pdf.addImage(url, "PNG", off, off, c.width, c.height, undefined, "FAST");
        if (shop) {
          pdf.setDrawColor(0); pdf.setLineWidth(0.01);
          const xs = [off, off + c.width], ys = [off, off + c.height];
          for (const x of xs) { pdf.line(x, 0, x, MK - 0.05); pdf.line(x, ph - MK + 0.05, x, ph); }
          for (const y of ys) { pdf.line(0, y, MK - 0.05, y); pdf.line(pw - MK + 0.05, y, pw, y); }
        }
        root.unmount(); el.remove();
        toast.loading(`Rendered ${i + 1} of ${list.length}…`, { id: t });
      }
      if (pdf && packetSigns) {
        if (packetWarnings.length && !confirm(`Production preflight found ${packetWarnings.length} issues:\n\n${packetWarnings.slice(0, 6).join("\n\n")}\n\nAll warnings will be included in the handoff. Export anyway?`)) { toast.message("Packet export cancelled", { id: t }); return; }
        const { zipSync, strToU8 } = await import("fflate");
        const zip = zipSync({ "print-shop-signs.pdf": new Uint8Array(pdf.output("arraybuffer")), "print-shop-manifest.csv": strToU8(manifestCsv(packetSigns)), "sign-and-braille-handoff.md": strToU8(handoffSummary(packetSigns, packetWarnings)) });
        const url = URL.createObjectURL(new Blob([new Uint8Array(zip).buffer], { type: "application/zip" }));
        const a = document.createElement("a"); a.href = url; a.download = "library-production-packet.zip"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
        setPacketOpen(false); toast.success(`Production packet ready: ${list.length} signs`, { id: t });
      } else { pdf?.save(name); toast.success(`Exported ${list.length} page${list.length === 1 ? "" : "s"}`, { id: t }); }
    } catch (e) { console.error(e); toast.error("PDF export failed.", { id: t }); }
    finally { host.remove(); setBusy(null); }
  };
  /** Renders any config off-screen to a PNG data URL at the given pixel ratio. */
  const renderOff = async (c: SignConfig, ratio: number) => {
    const host = document.createElement("div"); host.style.cssText = "position:fixed;left:-100000px;top:0;"; document.body.appendChild(host);
    const { createRoot } = await import("react-dom/client"); const { flushSync } = await import("react-dom"); const { toPng } = await import("html-to-image");
    const root = createRoot(host);
    try { ensureFont(c.headingFont); ensureFont(c.bodyFont); flushSync(() => root.render(<SignRenderer cfg={c} />)); await document.fonts.ready;
      return await toPng(host.firstElementChild as HTMLElement, { pixelRatio: ratio, width: c.width * CSS_PX_PER_IN, height: c.height * CSS_PX_PER_IN });
    } finally { root.unmount(); host.remove(); }
  };
  const tilePdf = async (sheet: "letter" | "tabloid", overlap: number) => {
    setBusy("all"); const t = toast.loading("Splitting into printer pages…");
    try {
      const [sw, sh] = sheet === "letter" ? [8.5, 11] : [11, 17];
      const { tiles, sheetW, sheetH } = bestTiling(cfg.width, cfg.height, sw, sh, overlap);
      const r = exportPixelRatio(cfg.width, cfg.height); const dpi = r.ratio * CSS_PX_PER_IN;
      const url = await renderOff(cfg, r.ratio);
      const img = new Image(); img.src = url; await img.decode();
      const { jsPDF } = await import("jspdf"); const o = sheetW > sheetH ? "landscape" : "portrait";
      const pdf = new jsPDF({ unit: "in", format: [sheetW, sheetH], orientation: o }); const M = 0.25;
      const cols = Math.max(...tiles.map((x) => x.col)) + 1, rows = Math.max(...tiles.map((x) => x.row)) + 1;
      tiles.forEach((tl, i) => {
        if (i) pdf.addPage([sheetW, sheetH], o);
        const cv = document.createElement("canvas"); cv.width = Math.round(tl.sw * dpi); cv.height = Math.round(tl.sh * dpi);
        cv.getContext("2d")!.drawImage(img, tl.sx * dpi, tl.sy * dpi, tl.sw * dpi, tl.sh * dpi, 0, 0, cv.width, cv.height);
        pdf.addImage(cv.toDataURL("image/jpeg", 0.92), "JPEG", M, M, tl.sw, tl.sh, undefined, "FAST");
        pdf.setDrawColor(120); pdf.setLineWidth(0.01); pdf.setLineDashPattern([0.08, 0.06], 0);
        if (tl.col > 0) pdf.line(M + overlap, M, M + overlap, M + tl.sh);
        if (tl.row > 0) pdf.line(M, M + overlap, M + tl.sw, M + overlap);
        pdf.setLineDashPattern([], 0); pdf.setDrawColor(0);
        for (const [x, y] of [[M, M], [M + tl.sw, M], [M, M + tl.sh], [M + tl.sw, M + tl.sh]] as const) { pdf.line(x - 0.15, y, x + 0.15, y); pdf.line(x, y - 0.15, x, y + 0.15); pdf.circle(x, y, 0.06); }
        pdf.setFontSize(7); pdf.setTextColor(80);
        pdf.text(`Tile ${tl.row + 1}-${tl.col + 1} (row ${tl.row + 1} of ${rows}, column ${tl.col + 1} of ${cols}) · page ${i + 1} of ${tiles.length} · overlap ${overlap}" on dashed edges`, M, sheetH - 0.1);
      });
      pdf.save(`${fileBase}-tiled-${sheet}.pdf`); toast.success(`Split onto ${tiles.length} ${sheet} page${tiles.length === 1 ? "" : "s"}`, { id: t });
    } catch (e) { console.error(e); toast.error("Tiled PDF failed.", { id: t }); } finally { setBusy(null); }
  };
  const exportSvg = async () => {
    const node = signRef.current; if (!node) return;
    try { await document.fonts.ready; const { toSvg } = await import("html-to-image"); const url = await toSvg(node, { width: W, height: H });
      const a = document.createElement("a"); a.href = url; a.download = `${fileBase}.svg`; a.click(); toast.success("SVG exported");
    } catch (e) { console.error(e); toast.error("SVG export failed."); }
  };
  const auditPdf = async () => {
    if (!saved.length) return;
    setBusy("all"); const t = toast.loading("Building aisle audit sheet…");
    try {
      const { jsPDF } = await import("jspdf"); const pdf = new jsPDF({ unit: "in", format: "letter" });
      const cw = 2.5, ch = 3.2, gx = 0.5, gy = 0.75;
      for (const [i, s] of saved.entries()) {
        const k = i % 6; if (i && !k) pdf.addPage();
        if (!k) { pdf.setFontSize(12); pdf.setTextColor(0); pdf.text("Aisle audit sheet · check each sign against the shelf, in order", 0.5, 0.5); }
        const x = gx + (k % 3) * (cw + 0.25), y = gy + Math.floor(k / 3) * (ch + 1.6);
        const sc = Math.min(cw / s.config.width, ch / s.config.height), w = s.config.width * sc, h = s.config.height * sc;
        const url = await renderOff(s.config, Math.max(0.4, 150 / CSS_PX_PER_IN * sc));
        pdf.addImage(url, "PNG", x + (cw - w) / 2, y, w, h, undefined, "FAST"); pdf.setDrawColor(180); pdf.rect(x + (cw - w) / 2, y, w, h);
        pdf.setFontSize(8); pdf.setTextColor(0);
        pdf.text(pdf.splitTextToSize(`${i + 1}. ${s.name}`, cw), x, y + ch + 0.2);
        pdf.setTextColor(90); pdf.text(pdf.splitTextToSize(`${s.config.aisle} · ${s.config.range.replace(/\n/g, " ")}`, cw), x, y + ch + 0.5);
        pdf.rect(x, y + ch + 0.75, 0.14, 0.14); pdf.text("Checked", x + 0.22, y + ch + 0.86);
        toast.loading(`Rendered ${i + 1} of ${saved.length}…`, { id: t });
      }
      pdf.save("aisle-audit-sheet.pdf"); toast.success("Audit sheet ready", { id: t });
    } catch (e) { console.error(e); toast.error("Audit sheet failed.", { id: t }); } finally { setBusy(null); }
  };
  const exportManifest = () => {
    const blob = new Blob([manifestCsv(saved)], { type: "text/csv" }); const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "print-shop-manifest.csv"; a.click(); URL.revokeObjectURL(a.href);
    toast.success(`Manifest lists ${saved.length} sign${saved.length === 1 ? "" : "s"} (files named like ${fileNameFor(saved[0]?.config ?? cfg, 0)})`);
  };
  const flip = { left: "right", right: "left" } as const;
  const exportAll = () => pdfFrom(saved.map((s) => s.config), "library-signs.pdf");
  const shopPdf = () => pdfFrom([cfg], `${fileBase}-print-shop.pdf`, true);
  const duplexPdf = () => pdfFrom([cfg, { ...cfg, arrow: cfg.arrow === "left" || cfg.arrow === "right" ? flip[cfg.arrow] : cfg.arrow }], `${fileBase}-double-sided.pdf`);
  const print = () => {
    let s = document.getElementById("page-size-style");
    if (!s) { s = document.createElement("style"); s.id = "page-size-style"; document.head.appendChild(s); }
    s.textContent = `@page { size: ${cfg.width}in ${cfg.height}in; margin: 0; }`;
    window.print();
  };

  const [pf, setPf] = useState<{ issues: Issue[]; run?: () => void } | null>(null);
  const check = async (run?: () => void) => {
    const node = signRef.current; if (!node) return run?.();
    const issues = await runPreflight(node, cfg).catch((e) => { console.error(e); return [] as Issue[]; });
    if (!issues.length && run) return run();
    setPf(run ? { issues, run } : { issues });
  };
  const guard = (f: () => void) => () => void check(f);

  const zooms: [string, () => void][] = [["Fit", fit], ["50%", () => zoomTo(0.5)], ["75%", () => zoomTo(0.75)], ["100%", () => zoomTo(1)]];
  const g = 0.25 * CSS_PX_PER_IN, b = 0.125 * CSS_PX_PER_IN;

  const steps = [
    ["Pick a collection", "Start on the Content tab: choose a collection, then edit the title, call numbers and aisle."],
    ["Make it yours", "Style changes the layout, colors and fonts. Use \"Make this my library's default\" to save your library name."],
    ["Print or batch", "Export a 300 DPI PNG or PDF, or import a spreadsheet on the Saved tab to make a whole aisle run at once."],
  ] as const;
  return (
    <LangContext.Provider value={lang}>
      <div className="no-print flex h-screen flex-col bg-background text-foreground">
        <header className="flex h-14 shrink-0 items-center gap-3 overflow-x-auto border-b border-border bg-card px-3">
          <Button variant="ghost" size="icon" onClick={() => setOpen(!open)} aria-label="Toggle editor">{open ? <PanelLeftClose /> : <PanelLeftOpen />}</Button>
          <div className="flex items-center gap-2"><span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground"><Library className="size-4" /></span><div className="shrink-0 whitespace-nowrap leading-tight"><div className="font-display text-sm font-bold">Signage Studio</div><div className="text-[11px] text-muted-foreground">Library end-panels</div></div></div>
          <div className="mx-2 h-6 w-px bg-border" />
          <span className="rounded bg-muted px-2 py-1 font-mono text-xs tabular-nums">{fmtSize(cfg.width, cfg.height, unit)}</span>
          <Button variant="ghost" size="icon" onClick={undo} aria-label="Undo (Ctrl+Z)"><Undo2 /></Button>
          <Button variant="ghost" size="icon" onClick={redo} aria-label="Redo (Ctrl+Shift+Z)"><Redo2 /></Button>
          <div className="flex rounded-md border border-border">
            {zooms.map(([l, f]) => <button key={l} onClick={f} className="px-2.5 py-1 text-xs font-medium text-muted-foreground transition first:rounded-l-md last:rounded-r-md hover:bg-muted hover:text-foreground">{l}</button>)}
          </div>
          <span className="w-12 text-xs tabular-nums text-muted-foreground">{Math.round(zoom * 100)}%</span>
          <label className="flex items-center gap-2 text-xs font-medium"><Switch checked={guides} onCheckedChange={setGuides} /> <ScanLine className="size-3.5" /> {t("Guides")}</label>
          <Button asChild variant="ghost" size="sm"><Link to="/manual"><BookOpen /> Manual</Link></Button>
          <label className="flex items-center gap-1 text-xs"><Languages className="size-3.5" /><select aria-label="Language" value={lang} onChange={(e) => setLang(e.target.value as Lang)} className="rounded border border-border bg-card px-1 py-0.5">{LANGS.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</select></label>
          <div className="ml-auto flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => void check()}><ClipboardCheck /> <span className="hidden lg:inline">Preflight</span></Button>
            <Button variant="outline" size="sm" onClick={guard(print)}><Printer /> <span className="hidden lg:inline">{t("Print")}</span></Button>
            <Button variant="outline" size="sm" onClick={guard(() => void exportPdf())} disabled={!!busy}><FileText /> {busy === "pdf" ? "Exporting…" : <span className="hidden lg:inline">{t("Export PDF")}</span>}</Button>
            <Button size="sm" onClick={guard(() => void exportPng())} disabled={!!busy}><Download /> {busy === "png" ? "Exporting…" : t("Export PNG (300 DPI)")}</Button>
          </div>
        </header>
        <div className="relative flex min-h-0 flex-1">
          {open && <aside className="absolute inset-y-0 left-0 z-20 w-[min(380px,90vw)] shrink-0 border-r border-border bg-sidebar shadow-lg md:static md:shadow-none"><Sidebar unit={unit} setUnit={setUnit} exportAll={() => void exportAll()} shopPdf={guard(() => void shopPdf())} duplexPdf={guard(() => void duplexPdf())} cfg={cfg} set={set} replace={setCfg} saved={saved} setSaved={setSaved} tools={{ tilePdf: (s, o) => check(() => void tilePdf(s, o)), exportSvg: () => check(() => void exportSvg()), auditPdf: () => void auditPdf(), exportManifest, productionPacket: () => { setPacketScope(saved.length ? "saved" : "current"); setPacketOpen(true); }, busy: !!busy }} /></aside>}
          <main ref={viewRef} className="canvas-backdrop relative min-w-0 flex-1 cursor-grab select-none overflow-hidden active:cursor-grabbing"
            style={{ touchAction: "none" }}
            onPointerDown={(e) => {
              const hit = (e.target as Element).closest?.("[data-part]") as HTMLElement | null;
              if (hit && signRef.current?.contains(hit)) { pts.current.clear();
                const n = hit.dataset["part"]!; const l = cfg.layout?.[n];
                const now = Date.now(), lt = lastTap.current; lastTap.current = { n, t: now };
                if (lt && lt.n === n && now - lt.t < 450 && (isTextPart(n) || cfg.elements?.some((x) => x.id === n && x.kind === "text"))) { setSel(n); setEditing(n); e.stopPropagation(); return; }
                elDrag.current = { n, sx: e.clientX, sy: e.clientY, ox: l?.x ?? 0, oy: l?.y ?? 0, m: false }; setSel(n);
                (e.currentTarget as Element).setPointerCapture?.(e.pointerId); e.stopPropagation(); return;
              }
              pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); drag.current = { x: e.clientX - offset.x, y: e.clientY - offset.y }; (e.target as Element).setPointerCapture?.(e.pointerId); }}
            onPointerMove={(e) => {
              const d = elDrag.current;
              if (d) { const k = zoom * CSS_PX_PER_IN; const up = d.m ? setCfgRaw : setCfg; d.m = true; up((c: SignConfig) => ({ ...c, layout: moveElement(c.layout, d.n, d.ox + (e.clientX - d.sx) / k, d.oy + (e.clientY - d.sy) / k, grid) })); return; }
              pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
              if (pts.current.size === 2) {
                const [a, b] = [...pts.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
                const d = Math.hypot(a.x - b.x, a.y - b.y); const r = viewRef.current!.getBoundingClientRect();
                if (pinch.current) zoomTo(zoom * (d / pinch.current), (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
                pinch.current = d; drag.current = null; return;
              }
              if (drag.current) setOffset({ x: e.clientX - drag.current.x, y: e.clientY - drag.current.y });
            }}
            onPointerUp={(e) => { if (elDrag.current) { elDrag.current = null; return; } pts.current.delete(e.pointerId); pinch.current = null; drag.current = null; }}
            onPointerCancel={(e) => { pts.current.delete(e.pointerId); pinch.current = null; drag.current = null; }}>
            <div style={{ position: "absolute", left: 0, top: 0, transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`, transformOrigin: "0 0", width: W, height: H }} className="shadow-sign">
              <SignRenderer ref={signRef} cfg={cfg} />
              {grid > 0 && (() => { const lw = 1 / zoom, st = grid * CSS_PX_PER_IN, ln = (c: string, o: number) => `linear-gradient(to right, ${c} ${o}px, ${c} ${o + lw}px, transparent ${o + lw}px), linear-gradient(to bottom, ${c} ${o}px, ${c} ${o + lw}px, transparent ${o + lw}px)`;
                return <div data-snap-grid className="pointer-events-none absolute inset-0" style={{ zIndex: 20, backgroundImage: `${ln("rgba(0,0,0,0.28)", 0)}, ${ln("rgba(255,255,255,0.45)", lw)}`, backgroundSize: `${st}px ${st}px` }} />; })()}
              {sel && <SelBox root={signRef.current} n={sel} zoom={zoom} cfg={cfg} resizable={!editing && (isTextPart(sel) || selCustom?.kind === "text")} onResize={(w, h, first) => { const sn = (v: number) => Math.max(0.25, grid > 0 ? Math.round(v / grid) * grid : Math.round(v * 100) / 100); (first ? setCfg : setCfgRaw)((c: SignConfig) => ({ ...c, layout: { ...c.layout, [sel]: { x: 0, y: 0, ...c.layout?.[sel], ...(w !== undefined ? { bw: sn(w) } : {}), ...(h !== undefined ? { bh: sn(h) } : {}) } } })); }} />}
              {editing && <InlineEdit root={signRef.current} n={editing} zoom={zoom} cfg={cfg} value={isTextPart(editing) ? cfg[TEXT_FIELDS[editing]] : cfg.elements?.find((x) => x.id === editing)?.text ?? ""} onChange={(v) => { if (isTextPart(editing)) set({ [TEXT_FIELDS[editing]]: v }); else patchCustom(editing, { text: v }); }} onDone={() => setEditing(null)} />}
              {hardwareZones(cfg.hardware, cfg.width, cfg.height).map((z, i) => <div key={i} data-hardware-zone className="pointer-events-none absolute" style={{ zIndex: 21, left: z.x * CSS_PX_PER_IN, top: z.y * CSS_PX_PER_IN, width: z.w * CSS_PX_PER_IN, height: z.h * CSS_PX_PER_IN, background: "repeating-linear-gradient(45deg, rgba(220,38,38,0.45) 0 6px, rgba(220,38,38,0.15) 6px 12px)", outline: `${1 / zoom}px solid rgb(220,38,38)` }} title="Covered by mounting hardware" />)}
              {guides && (<div className="pointer-events-none absolute inset-0">
                <div className="guide-bleed absolute" style={{ inset: b, borderWidth: 1 / zoom }} />
                <div className="guide-safe absolute" style={{ inset: g, borderWidth: 1 / zoom }} />
              </div>)}
            </div>
            {guides && <div className="pointer-events-none absolute bottom-3 left-3 flex gap-3 rounded-md bg-card/90 px-3 py-1.5 text-[11px] shadow-sm"><span className="flex items-center gap-1"><span className="guide-bleed inline-block size-2.5 border" />Bleed 0.125"</span><span className="flex items-center gap-1"><span className="guide-safe inline-block size-2.5 border" />Safe 0.25"</span></div>}
            <div data-elpanel onPointerDown={(e) => e.stopPropagation()} className="absolute left-3 top-3 z-10 max-h-[calc(100%-1.5rem)] w-64 space-y-2 overflow-y-auto rounded-md border border-border bg-card/95 p-2.5 text-xs shadow-sm">
              <label className="flex items-center gap-2 font-medium"><Grid3x3 className="size-3.5" />Snap grid
                <select aria-label="Snap grid" value={grid} onChange={(e) => set({ grid: Number(e.target.value) })} className="ml-auto rounded border border-border bg-card px-1 py-0.5">
                  {[[0, "Off"], [0.0625, '1/16"'], [0.125, '1/8"'], [0.25, '1/4"'], [0.5, '1/2"']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select></label>
              <details data-element-picker className="rounded border border-border bg-card px-1.5 py-1">
                <summary className="cursor-pointer select-none">{sel ? lbl(sel) : "Select an element…"}</summary>
                <div className="mt-1 grid max-h-40 grid-cols-2 gap-1 overflow-y-auto border-t border-border pt-1">
                  {[...partsForTemplate(cfg.template), ...(cfg.elements ?? []).map((e) => e.id)].map((n) => <button type="button" data-element={n} key={n} className={`rounded px-1 py-1 text-left hover:bg-muted ${sel === n ? "bg-accent font-medium" : ""}`} onClick={(e) => { setSel(n); e.currentTarget.closest("details")?.removeAttribute("open"); }}>{lbl(n)}</button>)}
                </div>
              </details>
              <div className="space-y-1">
                <div className="font-medium">Add element</div>
                <div className="grid grid-cols-5 gap-1">{(Object.keys(CUSTOM_LABELS) as CustomKind[]).map((k) => <button key={k} type="button" aria-label={`Add ${CUSTOM_LABELS[k].toLowerCase()}`} className="rounded border border-border py-1 hover:bg-muted" onClick={() => addCustom(k)}>{CUSTOM_LABELS[k]}</button>)}</div>
                {cfg.template !== "blank" && <button type="button" className="w-full rounded border border-dashed border-border py-1 text-muted-foreground hover:bg-muted hover:text-foreground" onClick={startBlank}>Start with a blank page</button>}
              </div>
              {sel ? (<div className="space-y-2 border-t border-border pt-2">
                <div className="flex items-center font-semibold">{lbl(sel)}<button className="ml-auto text-muted-foreground hover:text-foreground" aria-label="Deselect" onClick={() => setSel(null)}><X className="size-3.5" /></button></div>
                <label className="block">Size {Math.round((cfg.layout?.[sel]?.s ?? 1) * 100)}%<input aria-label="Element size" type="range" className="w-full" min={0.3} max={3} step={0.05} value={cfg.layout?.[sel]?.s ?? 1} onChange={(e) => setEl(sel, { s: Number(e.target.value) })} /></label>
                <label className="block">Rotation ({cfg.layout?.[sel]?.r ?? 0}°)<span className="mt-1 flex items-center gap-2"><input aria-label="Rotation degrees" type="number" step={1} value={cfg.layout?.[sel]?.r ?? 0} onChange={(e) => setEl(sel, { r: Number(e.target.value) })} className="w-20 rounded border border-border bg-card px-1.5 py-1" /><input aria-label="Rotation slider" type="range" className="min-w-0 flex-1" min={-180} max={180} step={1} value={Math.max(-180, Math.min(180, cfg.layout?.[sel]?.r ?? 0))} onChange={(e) => setEl(sel, { r: Number(e.target.value) })} /></span></label>
                {(isTextPart(sel) || selCustom?.kind === "text") && <div className="space-y-1">
                  <div className="font-medium">Text box size (in)</div>
                  <div className="grid grid-cols-[1fr_1fr_auto] items-end gap-1">
                    <label>Width<input aria-label="Text box width" type="number" min={0.25} step={0.125} placeholder="Auto" value={cfg.layout?.[sel]?.bw ?? ""} onChange={(e) => setEl(sel, { bw: e.target.value ? Math.max(0.25, Number(e.target.value)) : undefined })} className="w-full rounded border border-border bg-card px-1 py-0.5" /></label>
                    <label>Height<input aria-label="Text box height" type="number" min={0.25} step={0.125} placeholder="Auto" value={cfg.layout?.[sel]?.bh ?? ""} onChange={(e) => setEl(sel, { bh: e.target.value ? Math.max(0.25, Number(e.target.value)) : undefined })} className="w-full rounded border border-border bg-card px-1 py-0.5" /></label>
                    <button type="button" className="rounded border border-border px-1.5 py-0.5 hover:bg-muted" onClick={() => setEl(sel, { bw: undefined, bh: undefined })}>Auto</button>
                  </div>
                  <p className="text-muted-foreground">Or drag the square handles on the sign. Words wrap to fit the width.</p>
                </div>}
                {selCustom && <div className="space-y-1.5">
                  {selCustom.kind === "text" && <textarea aria-label="Element text" rows={2} value={selCustom.text ?? ""} onChange={(e) => patchCustom(selCustom.id, { text: e.target.value })} className="w-full rounded border border-border bg-card px-1.5 py-1" />}
                  {selCustom.kind === "text" && <TextStyleControls font={selCustom.font ?? "heading"} color={selCustom.color} fallbackColor={selCustom.color} extraFonts={CUSTOM_FONT_BASE} onChange={(p) => patchCustom(selCustom.id, { ...(p.font !== undefined || "font" in p ? { font: p.font ?? "heading" } : {}), ...(p.color ? { color: p.color } : {}) })} />}
                  {selCustom.kind === "text" && <label className="flex items-center gap-1"><input type="checkbox" checked={!!selCustom.bold} onChange={(e) => patchCustom(selCustom.id, { bold: e.target.checked })} />Bold</label>}
                  {selCustom.kind === "icon" && <select aria-label="Element icon" value={selCustom.icon} onChange={(e) => patchCustom(selCustom.id, { icon: e.target.value })} className="w-full rounded border border-border bg-card px-1 py-0.5">{SIGN_ICONS.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}</select>}
                  <label className="flex items-center gap-2">Color<input aria-label="Element color" type="color" value={selCustom.color} onChange={(e) => patchCustom(selCustom.id, { color: e.target.value })} className="ml-auto h-6 w-10" /></label>
                  <div className="grid grid-cols-2 gap-1">
                    <label>{selCustom.kind === "text" ? "Text height" : "Width"} (in)<input aria-label={selCustom.kind === "text" ? "Text height" : "Element width"} type="number" min={0.05} step={0.125} value={selCustom.kind === "text" ? selCustom.h : selCustom.w} onChange={(e) => { const v = Math.max(0.05, Number(e.target.value) || 0.05); patchCustom(selCustom.id, selCustom.kind === "text" ? { h: v } : { w: v }); }} className="w-full rounded border border-border bg-card px-1 py-0.5" /></label>
                    <label>{selCustom.kind === "text" ? "Box width" : "Height"} (in)<input aria-label={selCustom.kind === "text" ? "Text box width" : "Element height"} type="number" min={0.05} step={0.125} value={selCustom.kind === "text" ? selCustom.w : selCustom.h} onChange={(e) => { const v = Math.max(0.05, Number(e.target.value) || 0.05); patchCustom(selCustom.id, selCustom.kind === "text" ? { w: v } : { h: v }); }} className="w-full rounded border border-border bg-card px-1 py-0.5" /></label>
                  </div>
                </div>}
                {isTextPart(sel) && <div className="space-y-1.5">
                  <textarea aria-label="Element text" rows={2} value={cfg[TEXT_FIELDS[sel]]} onChange={(e) => set({ [TEXT_FIELDS[sel]]: e.target.value })} className="w-full rounded border border-border bg-card px-1.5 py-1" />
                  <TextStyleControls font={cfg.layout?.[sel]?.font} color={cfg.layout?.[sel]?.color} fallbackColor={cfg.palette.text} onChange={(p) => setEl(sel, p)} />
                </div>}
                <p className="text-[11px] text-muted-foreground">{(isTextPart(sel) || selCustom?.kind === "text") && "Tip: double-click text on the sign to type right in it."}</p>
                {(CURVABLE.includes(sel) || selCustom?.kind === "text") && <label className="block">Curve {cfg.layout?.[sel]?.curve ?? 0}°<input aria-label="Curve" type="range" className="w-full" min={-300} max={300} step={5} value={cfg.layout?.[sel]?.curve ?? 0} onChange={(e) => setEl(sel, { curve: Number(e.target.value) })} /></label>}
                <div className="grid grid-cols-4 gap-1">{([["←", -1, 0], ["→", 1, 0], ["↑", 0, -1], ["↓", 0, 1]] as const).map(([l, dx, dy]) => <button key={l} aria-label={`Nudge ${l}`} className="rounded border border-border py-0.5 hover:bg-muted" onClick={() => { const c = cfg.layout?.[sel]; const st = grid || 0.03125; setCfg((cc) => ({ ...cc, layout: moveElement(cc.layout, sel, (c?.x ?? 0) + dx * st, (c?.y ?? 0) + dy * st, grid) })); }}>{l}</button>)}</div>
                <button className="flex w-full items-center justify-center gap-1 rounded border border-destructive/40 py-1 text-destructive hover:bg-destructive/10" onClick={() => { if (selCustom) { deleteCustom(sel); return; } setCfg((c) => ({ ...c, layout: setElementHidden(c.layout, sel) })); setSel(null); }}><Trash2 className="size-3" />{selCustom ? "Delete this element" : "Remove this element"}</button>
                <button className="flex w-full items-center justify-center gap-1 rounded border border-border py-1 hover:bg-muted" onClick={() => resetEl(sel)}><RotateCcw className="size-3" />Reset this element</button>
              </div>) : <p className="text-muted-foreground">Click any element on the sign, or select it by name, to move, rotate, resize, curve or remove it.</p>}
              {hiddenParts.length > 0 && <div className="space-y-1 border-t border-border pt-2"><div className="font-medium">Removed elements</div>{hiddenParts.map(([n]) => <div key={n} className="flex items-center gap-1 text-muted-foreground"><span className="min-w-0 flex-1 truncate">{lbl(n)}</span><button className="text-primary hover:underline" onClick={() => setCfg((c) => ({ ...c, layout: setElementHidden(c.layout, n, false) }))}>Restore</button></div>)}</div>}
              {cfg.layout && Object.keys(cfg.layout).length > 0 && <button className="w-full rounded py-0.5 text-muted-foreground underline hover:text-foreground" onClick={() => { set({ layout: {} }); setSel(null); }}>Reset all element changes</button>}
            </div>
            <div className="pointer-events-none absolute bottom-3 right-3 rounded-md bg-card/90 px-3 py-1.5 text-[11px] text-muted-foreground shadow-sm"><Maximize className="mr-1 inline size-3" />Drag to pan · Ctrl/⌘ + scroll to zoom</div>
          </main>
        </div>
      </div>
      <div className="print-only"><SignRenderer cfg={cfg} /></div>
      <Dialog open={packetOpen} onOpenChange={(o) => { if (!busy) setPacketOpen(o); }}>
        <DialogContent className="no-print max-w-lg">
          <DialogHeader><DialogTitle>Export Production Packet</DialogTitle><DialogDescription>Print-shop files and tactile fabrication handoff.</DialogDescription></DialogHeader>
          <label className="space-y-1 text-sm">Signs<select aria-label="Production packet scope" disabled={!!busy} className="w-full rounded-md border border-input bg-background px-2 py-2" value={packetScope} onChange={(e) => setPacketScope(e.target.value as typeof packetScope)}><option value="saved" disabled={!saved.length}>All saved signs ({saved.length})</option><option value="current">Current sign</option></select></label>
          <ul className="list-disc space-y-1 pl-5 text-sm"><li>Print-shop PDF · 0.125″ bleed and crop marks</li><li>CSV manifest · substrate, finish and mounting</li><li>Sign wording, tactile Braille handoff and preflight findings</li></ul>
          <p className="text-xs text-muted-foreground">Printed dots are not tactile. Grade 2 is a limited preview, not full UEB translation. A qualified fabricator must verify translation and accessibility requirements.</p>
          <DialogFooter><Button variant="outline" disabled={!!busy} onClick={() => setPacketOpen(false)}>Cancel</Button><Button disabled={!!busy || (packetScope === "saved" && !saved.length)} onClick={() => { const signs = packetScope === "saved" ? saved : [{ id: "current", name: cfg.title, savedAt: Date.now(), config: cfg }]; void pdfFrom(signs.map((s) => s.config), "print-shop-signs.pdf", true, signs); }}><Download />{busy ? "Preparing packet…" : "Download ZIP"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={!!pf} onOpenChange={(o) => !o && setPf(null)}>
        <DialogContent className="no-print max-w-lg">
          <DialogHeader>
            <DialogTitle>Print preflight</DialogTitle>
            <DialogDescription>{pf?.issues.length ? `${pf.issues.length} thing${pf.issues.length === 1 ? "" : "s"} to check before printing.` : "No problems found. This sign is ready to print."}</DialogDescription>
          </DialogHeader>
          <ul className="max-h-80 space-y-2 overflow-y-auto">
            {pf?.issues.map((i, n) => (
              <li key={n} className="flex gap-2 rounded-md border border-border p-2 text-sm">
                <AlertTriangle className={`mt-0.5 size-4 shrink-0 ${i.level === "error" ? "text-destructive" : "text-muted-foreground"}`} />
                <div><div className="font-medium">{i.title}</div><div className="text-xs text-muted-foreground">{i.detail}</div></div>
              </li>
            ))}
            {pf && !pf.issues.length && <li className="flex items-center gap-2 text-sm"><CheckCircle2 className="size-4 text-primary" /> Text, fonts, photo and page size all look good.</li>}
          </ul>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPf(null)}>{pf?.run ? "Cancel" : "Close"}</Button>
            {pf?.run && <Button onClick={() => { const r = pf.run; setPf(null); r?.(); }}>Export anyway</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {tour !== null && (
        <div role="dialog" aria-label="Welcome tour" className="no-print fixed bottom-6 right-6 z-50 w-80 rounded-lg border border-border bg-card p-4 shadow-lg">
          <button aria-label="Close tour" onClick={endTour} className="absolute right-2 top-2 text-muted-foreground hover:text-foreground"><X className="size-4" /></button>
          <div className="text-[11px] font-semibold uppercase tracking-wide text-primary">Step {tour + 1} of {steps.length}</div>
          <div className="mt-1 font-display font-bold">{steps[tour]![0]}</div>
          <p className="mt-1 text-sm text-muted-foreground">{steps[tour]![1]}</p>
          <div className="mt-3 flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={endTour}>Skip</Button>
            <Button size="sm" onClick={() => (tour + 1 < steps.length ? setTour(tour + 1) : endTour())}>{tour + 1 < steps.length ? "Next" : "Done"}</Button>
          </div>
        </div>
      )}
    </LangContext.Provider>
  );
}

function SelBox({ root, n, zoom, cfg, resizable, onResize }: { root: HTMLElement | null; n: string; zoom: number; cfg: SignConfig; resizable?: boolean; onResize?: (w: number | undefined, h: number | undefined, first: boolean) => void }) {
  const rs = useRef<{ sx: number; sy: number; w: number; h: number; dw: boolean; dh: boolean; first: boolean } | null>(null);
  const [r, setR] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = root?.querySelector(`[data-part="${n}"]`); if (!root || !el) { setR(null); return; }
    const b = root.getBoundingClientRect(), e = el.getBoundingClientRect(), k = b.width / (cfg.width * CSS_PX_PER_IN) || 1;
    setR({ x: (e.left - b.left) / k, y: (e.top - b.top) / k, w: e.width / k, h: e.height / k });
  }, [root, n, cfg, zoom]);
  if (!r) return null;
  const hs = 12 / zoom;
  const handle = (dw: boolean, dh: boolean, label: string, pos: CSSProperties, cursor: string) => <div role="slider" aria-label={label} aria-valuenow={0} data-resize-handle={label}
    className="pointer-events-auto absolute rounded-[2px] border-primary bg-white" style={{ ...pos, width: hs, height: hs, borderWidth: 2 / zoom, borderStyle: "solid", cursor, touchAction: "none" }}
    onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); const s = cfg.layout?.[n]?.s ?? 1; rs.current = { sx: e.clientX, sy: e.clientY, w: r.w / s / CSS_PX_PER_IN, h: r.h / s / CSS_PX_PER_IN, dw, dh, first: true }; e.currentTarget.setPointerCapture?.(e.pointerId); }}
    onPointerMove={(e) => { const d = rs.current; if (!d) return; e.stopPropagation(); const s = cfg.layout?.[n]?.s ?? 1, k = zoom * CSS_PX_PER_IN * s; onResize?.(d.dw ? d.w + (e.clientX - d.sx) / k : undefined, d.dh ? d.h + (e.clientY - d.sy) / k : undefined, d.first); d.first = false; }}
    onPointerUp={(e) => { e.stopPropagation(); rs.current = null; }} />;
  return <div className="pointer-events-none absolute border-primary" style={{ left: r.x, top: r.y, width: r.w, height: r.h, borderWidth: 2 / zoom, borderStyle: "dashed", zIndex: 25 }}>
    {resizable && <>
      {handle(true, false, "Resize text box width", { right: -hs / 2, top: `calc(50% - ${hs / 2}px)` }, "ew-resize")}
      {handle(false, true, "Resize text box height", { bottom: -hs / 2, left: `calc(50% - ${hs / 2}px)` }, "ns-resize")}
      {handle(true, true, "Resize text box", { right: -hs / 2, bottom: -hs / 2 }, "nwse-resize")}
    </>}
  </div>;
}

function InlineEdit({ root, n, zoom, cfg, value, onChange, onDone }: { root: HTMLElement | null; n: string; zoom: number; cfg: SignConfig; value: string; onChange: (v: string) => void; onDone: () => void }) {
  const [r, setR] = useState<{ x: number; y: number; w: number; h: number; font: string; size: number; color: string } | null>(null);
  useLayoutEffect(() => {
    const el = root?.querySelector(`[data-part="${n}"]`) as HTMLElement | null; if (!root || !el) { onDone(); return; }
    if (r) return;
    const b = root.getBoundingClientRect(), e = el.getBoundingClientRect(), k = b.width / (cfg.width * CSS_PX_PER_IN) || 1;
    const cs = getComputedStyle(el);
    setR({ x: (e.left - b.left) / k, y: (e.top - b.top) / k, w: Math.max(e.width / k, 120), h: Math.max(e.height / k, 40), font: cs.fontFamily, size: parseFloat(cs.fontSize) || 24, color: cs.color });
  }, [root, n, cfg, zoom, r, onDone]);
  const ta = useRef<HTMLTextAreaElement>(null);
  const born = useRef(Date.now());
  useEffect(() => { const t = setTimeout(() => { ta.current?.focus(); ta.current?.select(); }, 60); return () => clearTimeout(t); }, [r]);
  if (!r) return null;
  return <textarea ref={ta} aria-label="Edit text on sign" value={value} onChange={(e) => onChange(e.target.value)} onBlur={() => { if (Date.now() - born.current > 300) onDone(); else setTimeout(() => ta.current?.focus(), 0); }}
    onKeyDown={(e) => { if (e.key === "Escape" || (e.key === "Enter" && (e.metaKey || e.ctrlKey))) { e.preventDefault(); onDone(); } e.stopPropagation(); }}
    onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}
    className="absolute resize rounded-sm border-primary bg-white/95 p-1 outline-hidden"
    style={{ left: r.x, top: r.y, width: r.w, height: r.h, zIndex: 30, borderWidth: 2 / zoom, borderStyle: "solid", fontFamily: r.font, fontSize: r.size, lineHeight: 1.1, color: r.color === "rgb(255, 255, 255)" ? "#111" : r.color }} />;
}
