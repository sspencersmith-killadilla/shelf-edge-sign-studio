/** Per-element layout overrides. Offsets are stored in inches so they survive size changes and exports. */
export interface ElementLayout { x: number; y: number; s?: number; curve?: number; r?: number; hidden?: boolean; font?: string | undefined; color?: string | undefined; bw?: number | undefined; bh?: number | undefined }
export type Layout = Record<string, ElementLayout>;

export const ELEMENT_LABELS: Record<string, string> = {
  header: "Library header", title: "Title", title2: "Second-language title", range: "Call number", sub: "Sub-ranges", aisle: "Aisle", zone: "Floor / zone", footer: "Footer", icon: "Icon", arrow: "Arrow",
  frame: "Outer frame", qr: "QR code", braille: "Braille reference",
  "header-band": "Header band", "accent-bar": "Accent stripe", "footer-rule": "Footer line",
  "outer-frame": "Editorial outer frame", "inner-frame": "Editorial inner frame", "title-rule": "Title divider", "range-rule": "Call-number divider",
  "side-bar": "Wayfinding color bar", "wayfinding-rule": "Wayfinding divider",
  "circle": "Large circle", "square": "Rounded square", "dot": "Small circle", "icon-badge": "Icon badge", "range-badge": "Call-number badge",
  "book-top": "Top swoosh", "book-wings": "Book page curves", "book-band": "Bottom book band", "book-divider": "Center divider",
  "swiss-rule": "Hairline rule", "swiss-block": "Grid block", "ada-badge": "Aisle badge", "braille-zone": "Braille zone", "lang-divider": "Language divider", "lang-card": "Language cards",
  "filigree": "Corner filigree", "heritage-rule": "Ornamental rule", "ribbon": "Edge ribbon", "strip-band": "Strip color band",
  "scrim": "Image shade", "glass-card": "Glass card", "card-accent": "Card accent line",
};
/** Template text parts mapped to the sign field that holds their wording. */
export const TEXT_FIELDS = { header: "header", title: "title", title2: "titleAlt", range: "range", sub: "subRanges", aisle: "aisle", zone: "zone", footer: "footer" } as const;
export type TextPart = keyof typeof TEXT_FIELDS;
export const isTextPart = (n: string): n is TextPart => n in TEXT_FIELDS;
/** Elements that are plain text and can be curved along an arc. */
export const CURVABLE = ["header", "title", "title2", "range", "sub", "zone", "footer"];

const COMMON_PARTS = ["header", "title", "title2", "range", "sub", "aisle", "zone", "footer", "icon", "arrow", "frame", "qr", "braille"];
const TEMPLATE_PARTS: Record<string, string[]> = {
  civic: ["header-band", "accent-bar", "footer-rule"],
  editorial: ["outer-frame", "inner-frame", "title-rule", "range-rule"],
  wayfinding: ["side-bar", "wayfinding-rule"],
  playful: ["circle", "square", "dot", "icon-badge", "range-badge"],
  overlay: ["scrim", "glass-card", "card-accent"],
  minimal: ["swiss-rule", "swiss-block"], ada: ["ada-badge", "braille-zone"], bilingual: ["lang-card", "lang-divider"],
  heritage: ["filigree", "heritage-rule"], ribbon: ["ribbon"], strip: ["strip-band"],
};
export function partsForTemplate(template: string) { if (template === "blank") return ["frame", "qr", "braille"]; if (template.startsWith("book-")) return ["title", "range", "book-top", "book-wings", "book-band", "book-divider", "frame", "qr", "braille"]; return [...COMMON_PARTS, ...(TEMPLATE_PARTS[template] ?? [])]; }

/** Snaps a value in inches to the nearest grid step; a step of 0 disables snapping. */
export function snap(v: number, step: number) {
  if (!step) return Math.round(v * 1000) / 1000;
  return Math.round(Math.round(v / step) * step * 10000) / 10000;
}

export function moveElement(layout: Layout | undefined, name: string, x: number, y: number, step: number): Layout {
  const cur = layout?.[name] ?? { x: 0, y: 0 };
  return { ...layout, [name]: { ...cur, x: snap(x, step), y: snap(y, step) } };
}

export function setElementHidden(layout: Layout | undefined, name: string, hidden = true): Layout {
  const cur = layout?.[name] ?? { x: 0, y: 0 };
  return { ...layout, [name]: { ...cur, hidden } };
}

/** Geometry for text laid on a circular arc spanning `deg` degrees (positive arches up, negative smiles). */
export function arcGeometry(textWidth: number, fontSize: number, deg: number) {
  const a = Math.min(Math.abs(deg), 340) * Math.PI / 180;
  const r = textWidth / a;
  const half = a / 2;
  const chord = half >= Math.PI / 2 ? 2 * r : 2 * r * Math.sin(half);
  const sag = r * (1 - Math.cos(half));
  const pad = fontSize * 0.6;
  const w = chord + pad * 2, h = sag + fontSize * 1.6;
  const cx = w / 2, large = a > Math.PI ? 1 : 0;
  const x1 = cx - r * Math.sin(Math.min(half, Math.PI)), x2 = cx + r * Math.sin(Math.min(half, Math.PI));
  let d: string;
  if (deg > 0) { const yEnd = sag + fontSize * 1.1; d = `M ${x1} ${yEnd} A ${r} ${r} 0 ${large} 1 ${x2} ${yEnd}`; }
  else { const yEnd = fontSize * 1.1; d = `M ${x1} ${yEnd} A ${r} ${r} 0 ${large} 0 ${x2} ${yEnd}`; }
  return { w, h, d, r };
}

/** A free-form element added by staff (used for blank, fully custom panels). Positions and sizes are in inches. */
export type CustomKind = "text" | "box" | "circle" | "line" | "icon";
export interface CustomElement { id: string; kind: CustomKind; x0: number; y0: number; w: number; h: number; color: string; text?: string; font?: string; bold?: boolean; icon?: string }
export const CUSTOM_LABELS: Record<CustomKind, string> = { text: "Text", box: "Box", circle: "Circle", line: "Line", icon: "Icon" };

/** Creates a new element centered on a sign of the given size (inches). */
export function newCustomElement(kind: CustomKind, id: string, signW: number, signH: number, color: string): CustomElement {
  const dims: Record<CustomKind, [number, number]> = { text: [Math.min(signW * 0.8, 8), 1], box: [Math.min(signW * 0.5, 4), Math.min(signH * 0.2, 3)], circle: [3, 3], line: [Math.min(signW * 0.7, 6), 0.125], icon: [2, 2] };
  const [w, h] = dims[kind];
  const el: CustomElement = { id, kind, w, h, x0: Math.round(((signW - w) / 2) * 100) / 100, y0: Math.round(((signH - h) / 2) * 100) / 100, color };
  if (kind === "text") { el.text = "NEW TEXT"; el.font = "heading"; el.bold = true; }
  if (kind === "icon") el.icon = "BookOpen";
  return el;
}

export function customLabel(els: CustomElement[] | undefined, id: string) {
  const i = els?.findIndex((e) => e.id === id) ?? -1; const e = els?.[i];
  if (!e) return undefined;
  return e.kind === "text" && e.text ? `Text: ${e.text.slice(0, 18)}` : `${CUSTOM_LABELS[e.kind]} ${i + 1}`;
}
