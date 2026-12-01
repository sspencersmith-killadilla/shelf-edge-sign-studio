import type { SavedSign, SignConfig } from "./types";
import { opacUrl, type OpacId } from "./opac";

/** One printable sheet of a tiled poster. Source offsets/sizes are in sign inches. */
export interface Tile { row: number; col: number; sx: number; sy: number; sw: number; sh: number }

/**
 * Splits a sign into sheets that fit a printer page. Each sheet keeps `margin` unprintable inches on every side,
 * and neighboring tiles repeat `overlap` inches so they can be glued or taped together.
 */
export function tileSheets(wIn: number, hIn: number, sheetW: number, sheetH: number, overlap = 0.5, margin = 0.25): Tile[] {
  const pw = sheetW - margin * 2, ph = sheetH - margin * 2;
  if (pw <= overlap || ph <= overlap) throw new Error("Sheet too small for this overlap");
  const count = (total: number, page: number) => total <= page ? 1 : Math.ceil((total - overlap) / (page - overlap));
  const cols = count(wIn, pw), rows = count(hIn, ph);
  const tiles: Tile[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const sx = c * (pw - overlap), sy = r * (ph - overlap);
    tiles.push({ row: r, col: c, sx, sy, sw: Math.min(pw, wIn - sx), sh: Math.min(ph, hIn - sy) });
  }
  return tiles;
}

/** Picks the sheet orientation that needs fewer pages. */
export function bestTiling(wIn: number, hIn: number, sheetW: number, sheetH: number, overlap = 0.5) {
  const a = tileSheets(wIn, hIn, sheetW, sheetH, overlap), b = tileSheets(wIn, hIn, sheetH, sheetW, overlap);
  return b.length < a.length ? { tiles: b, sheetW: sheetH, sheetH: sheetW } : { tiles: a, sheetW, sheetH };
}

export interface Rect { x: number; y: number; w: number; h: number }
/** Mounting hardware that hides part of a sign. Zones are in inches from the sign's top-left. */
export const HARDWARE: { id: string; label: string; note: string; zones: (w: number, h: number) => Rect[] }[] = [
  { id: "none", label: "No hardware", note: "", zones: () => [] },
  { id: "channel-bottom", label: "Shelf-end channel (0.75\" bottom lip)", note: "Typical Demco/Brodart steel end-panel channel with a bottom retaining lip.", zones: (w, h) => [{ x: 0, y: h - 0.75, w, h: 0.75 }] },
  { id: "channel-both", label: "Top & bottom channel (0.5\" lips)", note: "Slide-in channels that cover the top and bottom edges.", zones: (w, h) => [{ x: 0, y: 0, w, h: 0.5 }, { x: 0, y: h - 0.5, w, h: 0.5 }] },
  { id: "acrylic", label: "Acrylic frame (0.375\" all sides)", note: "Snap or slide-in acrylic holders that overlap every edge.", zones: (w, h) => [{ x: 0, y: 0, w, h: 0.375 }, { x: 0, y: h - 0.375, w, h: 0.375 }, { x: 0, y: 0, w: 0.375, h }, { x: w - 0.375, y: 0, w: 0.375, h }] },
  { id: "side-clips", label: "Side clips (1\" × 0.5\" at corners)", note: "Spacesaver-style corner clips on the side edges.", zones: (w, h) => [{ x: 0, y: 0, w: 0.5, h: 1 }, { x: w - 0.5, y: 0, w: 0.5, h: 1 }, { x: 0, y: h - 1, w: 0.5, h: 1 }, { x: w - 0.5, y: h - 1, w: 0.5, h: 1 }] },
];
export const hardwareZones = (id: string | undefined, w: number, h: number) => HARDWARE.find((x) => x.id === id)?.zones(w, h) ?? [];
export const intersects = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Fields that make up a sign's look; style sync copies these and keeps each sign's own wording. */
export const STYLE_KEYS = ["template", "palette", "headingFont", "bodyFont", "titleScale", "rangeScale", "bodyScale", "align", "padding", "frame", "showHeader", "header", "footer", "showIcon", "showAisle", "showZone", "image", "imageFit", "focal", "tint", "tintOpacity", "blur", "dir", "braille", "brailleGrade", "hardware"] as const satisfies readonly (keyof SignConfig)[];

/** Applies the style of `from` to `to`, keeping to's title, call numbers, sub-ranges, aisle, zone, arrow, icon, size and QR. */
export function syncStyle(from: SignConfig, to: SignConfig): SignConfig {
  const out = { ...to } as Record<string, unknown>;
  for (const k of STYLE_KEYS) out[k] = structuredClone(from[k]);
  const layout: SignConfig["layout"] = structuredClone(from.layout ?? {});
  // Custom content belongs to the destination, not the master design.
  for (const e of to.elements ?? []) {
    const customLayout = to.layout?.[e.id];
    if (customLayout) layout[e.id] = structuredClone(customLayout);
  }
  out["layout"] = layout;
  return out as unknown as SignConfig;
}

const csvCell = (v: string | number) => { const s = String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const fileNameFor = (c: SignConfig, i: number) => `${String(i + 1).padStart(3, "0")}-${(c.title || "sign").split("\n")[0]!.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${c.width}x${c.height}in.pdf`;

/** Print-shop manifest: one row per sign in shelf order. */
export function manifestCsv(signs: SavedSign[]) {
  const head = ["#", "File", "Name", "Aisle", "Title", "Call numbers", "Width (in)", "Height (in)", "Quantity", "Substrate", "Finish", "Mounting", "Zone/Floor"];
  const rows = signs.map((s, i) => [i + 1, fileNameFor(s.config, i), s.name, s.config.aisle, s.config.title.replace(/\n/g, " "), s.config.range.replace(/\n/g, " "), s.config.width, s.config.height, 1, s.config.width * s.config.height > 200 ? "3 mm PVC or rigid styrene" : "80 lb cover stock or 0.03\" styrene", "Non-glare matte (ADA)", HARDWARE.find((h) => h.id === s.config.hardware)?.label ?? "None", s.config.zone]);
  return [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
}

export type BatchFilter = { kind: "all" | "zone" | "aisle" | "template"; value: string };
export function matchesBatch(sign: SavedSign, filter: BatchFilter) {
  const value = filter.value.trim().toLowerCase();
  if (filter.kind === "all") return true;
  if (filter.kind === "zone") return sign.config.zone.trim().toLowerCase() === value;
  if (filter.kind === "aisle") return !!value && sign.config.aisle.trim().toLowerCase().startsWith(value);
  return sign.config.template === filter.value;
}
export type BulkChange =
  | { kind: "zone"; value: string }
  | { kind: "arrow"; value: SignConfig["arrow"] }
  | { kind: "footer"; enabled: boolean }
  | { kind: "qr"; preset: OpacId | "shared"; address: string };

export function bulkUpdate(signs: SavedSign[], ids: ReadonlySet<string>, change: BulkChange): SavedSign[] {
  if (change.kind === "qr") {
    const url = new URL(change.address.includes("://") ? change.address : `https://${change.address}`);
    if (!["https:", "http:"].includes(url.protocol) || !url.hostname.includes(".")) throw new Error("Enter a valid HTTP or HTTPS catalog address");
  }
  return signs.map((s) => {
    if (!ids.has(s.id)) return s;
    const c = s.config;
    let patch: Partial<SignConfig>;
    if (change.kind === "zone") patch = { zone: change.value.trim(), showZone: !!change.value.trim() };
    else if (change.kind === "arrow") patch = { arrow: change.value, layout: { ...c.layout, arrow: { x: 0, y: 0, ...c.layout?.["arrow"], hidden: change.value === "none" } } };
    else if (change.kind === "footer") patch = { layout: { ...c.layout, footer: { x: 0, y: 0, ...c.layout?.["footer"], hidden: !change.enabled } } };
    else patch = { qr: change.preset === "shared" ? new URL(change.address.includes("://") ? change.address : `https://${change.address}`).href : opacUrl(change.preset, change.address, c.range), layout: { ...c.layout, qr: { x: 0, y: 0, ...c.layout?.["qr"], hidden: false } } };
    return { ...s, config: { ...c, ...patch }, savedAt: Date.now() };
  });
}

export function handoffSummary(signs: SavedSign[], warnings: string[] = []) {
  return ["# Library signage production handoff", "", "PDF: print-shop-signs.pdf — one page per sign in Saved order. Trim sizes exclude 0.125 inch bleed and crop-mark margins. Print at actual size; colors are RGB and require a shop proof.", "Manifest File names identify suggested individual output names; PDF page numbers follow the # column. Substrate and finish are suggestions, not a compliance certification.", "", "## Tactile Braille / accessibility", "Printed Braille dots are NOT tactile. The Grade 2 preview is a limited common-contraction approximation, NOT a complete UEB translation. A qualified fabricator must translate the source wording, verify language, dot dimensions, spacing, raised characters, placement and applicable local accessibility requirements. No fabrication-ready Braille paths are supplied.", "", "## Preflight review", ...(warnings.length ? warnings : ["No preflight warnings detected; this is not an accessibility certification."]), "", ...signs.flatMap((s, i) => [
    `## ${i + 1}. ${s.name}`, `Suggested file: ${fileNameFor(s.config, i)}`, `Trim: ${s.config.width} × ${s.config.height} inches`, `Template: ${s.config.template}`, `Zone/Floor: ${s.config.zone}`, `Aisle: ${s.config.aisle}`, `Title: ${s.config.title}`, `Second-language title: ${s.config.titleAlt}`, `Call-number source wording: ${s.config.range}`, `Sub-ranges: ${s.config.subRanges}`, `Footer source wording: ${s.config.footer}`, `Catalog QR: ${s.config.qr || "None"}`, `Braille reference requested: ${s.config.braille ? `Grade ${s.config.brailleGrade ?? 1}; translate the call-number source wording independently` : "No; confirm tactile requirements with the library"}`, `Mounting: ${HARDWARE.find((h) => h.id === s.config.hardware)?.label ?? "None"}`, ...((s.config.elements ?? []).filter((e) => e.kind === "text").map((e) => `Custom text source: ${e.text ?? ""}`)), "",
  ])].join("\n");
}
