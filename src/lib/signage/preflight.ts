import type { SignConfig } from "./types";
import { CSS_PX_PER_IN, SIZE_PRESETS, exportPixelRatio } from "./size";
import { HARDWARE, hardwareZones, intersects } from "./production";
import { contrastRatio } from "./contrast";

export interface Issue { level: "error" | "warn"; title: string; detail: string }

/** Page-size problems: preset label not matching the dimensions, or export falling below 300 DPI. */
export function pageSizeIssues(cfg: Pick<SignConfig, "sizePreset" | "width" | "height">): Issue[] {
  const out: Issue[] = [];
  const p = SIZE_PRESETS.find((s) => s.id === cfg.sizePreset);
  if (p && p.id !== "custom") {
    const ok = (a: number, b: number) => Math.abs(a - b) < 0.02;
    if (!((ok(p.w, cfg.width) && ok(p.h, cfg.height)) || (ok(p.h, cfg.width) && ok(p.w, cfg.height))))
      out.push({ level: "error", title: "Page size doesn't match", detail: `The size is set to ${p.label}, but the sign is ${cfg.width}" × ${cfg.height}". Pick the size again or switch to Custom.` });
  }
  const r = exportPixelRatio(cfg.width, cfg.height);
  if (r.capped) out.push({ level: "warn", title: "Lower export resolution", detail: `At this size the file exports at ${r.dpi} DPI instead of 300.` });
  return out;
}

const NAMES: Record<string, string> = { header: "Library header", title: "Section title", title2: "Second-language title", range: "Call number range", sub: "Sub-ranges", aisle: "Aisle", zone: "Floor / zone", footer: "Footer note" };
const GENERIC = new Set(["serif", "sans-serif", "monospace", "system-ui", "georgia"]);

function textRects(el: Element) { const r = document.createRange(); r.selectNodeContents(el); return [...r.getClientRects()]; }

function missingGlyphs(text: string, family: string) {
  const ctx = document.createElement("canvas").getContext("2d"); if (!ctx) return [];
  const miss = new Set<string>();
  for (const ch of new Set(text.replace(/\s/g, ""))) {
    const w = (fb: string) => { ctx.font = `40px "${family}", ${fb}`; return ctx.measureText(ch).width; };
    const a = w("monospace"), b = w("serif"), c = w("sans-serif");
    if (a !== b || a !== c) miss.add(ch);
  }
  return [...miss];
}

async function imageSize(src: string) {
  return new Promise<{ w: number; h: number } | null>((res) => { const i = new Image(); i.onload = () => res({ w: i.naturalWidth, h: i.naturalHeight }); i.onerror = () => res(null); i.src = src; });
}

/** Inspects the live rendered sign before export. */
export async function runPreflight(node: HTMLElement, cfg: SignConfig): Promise<Issue[]> {
  const out: Issue[] = [];
  await document.fonts.ready;
  const root = node.getBoundingClientRect();
  const k = root.width / (cfg.width * CSS_PX_PER_IN) || 1;
  const safe = 0.25 * CSS_PX_PER_IN * k;
  const els = [...node.querySelectorAll<HTMLElement>("[data-txt]")];
  for (const el of els) {
    const name = NAMES[el.dataset["txt"] ?? ""] ?? "Text";
    const rects = textRects(el);
    const cut = rects.some((r) => r.left < root.left - 1 || r.right > root.right + 1 || r.top < root.top - 1 || r.bottom > root.bottom + 1);
    if (cut) out.push({ level: "error", title: `${name} is cut off`, detail: "Part of this text runs past the sign edge. Shorten it or lower its size." });
    else if (rects.some((r) => r.left < root.left + safe || r.right > root.right - safe || r.top < root.top + safe || r.bottom > root.bottom - safe))
      out.push({ level: "warn", title: `${name} is near the trim edge`, detail: "It sits inside the 0.25\" safe margin and may be trimmed by a print shop." });
  }
  out.push(...adaIssues(els, cfg));
  const zones = hardwareZones(cfg.hardware, cfg.width, cfg.height);
  if (zones.length) {
    const hw = HARDWARE.find((h) => h.id === cfg.hardware)?.label ?? "Mounting hardware";
    const toIn = (r: DOMRect) => ({ x: (r.left - root.left) / k / CSS_PX_PER_IN, y: (r.top - root.top) / k / CSS_PX_PER_IN, w: r.width / k / CSS_PX_PER_IN, h: r.height / k / CSS_PX_PER_IN });
    for (const el of els) if (textRects(el).some((r) => zones.some((z) => intersects(toIn(r), z))))
      out.push({ level: "error", title: `${NAMES[el.dataset["txt"] ?? ""] ?? "Text"} is hidden by hardware`, detail: `${hw} covers part of this text. Move it away from the shaded area.` });
    for (const sel of ["[data-part=qr]", "[data-part=braille]"]) { const n = node.querySelector(sel); if (n && zones.some((z) => intersects(toIn(n.getBoundingClientRect()), z))) out.push({ level: "error", title: `${sel.includes("qr") ? "QR code" : "Braille"} is hidden by hardware`, detail: `${hw} covers it. Move it away from the shaded area.` }); }
  }
  const checked = new Map<string, string>();
  for (const el of els) {
    const fam = getComputedStyle(el).fontFamily.split(",")[0]!.trim().replace(/^["']|["']$/g, "");
    if (!fam || GENERIC.has(fam.toLowerCase())) continue;
    checked.set(fam, (checked.get(fam) ?? "") + (el.textContent ?? ""));
  }
  for (const [fam, text] of checked) {
    await document.fonts.load(`40px "${fam}"`, text).catch(() => []);
    const miss = missingGlyphs(text, fam);
    if (miss.length) out.push({ level: "error", title: `Missing letters in ${fam}`, detail: `${fam} has no ${miss.slice(0, 8).join(" ")}. These print in a fallback font. Try a Noto font.` });
  }
  if (node.dataset["overlap"] === "1") out.push({ level: "error", title: "QR code or braille covers text", detail: "There is no free space for them on this layout. Shorten text, make the sign larger or turn one off." });
  if (cfg.image) {
    const s = await imageSize(cfg.image);
    if (!s) out.push({ level: "error", title: "Background photo won't load", detail: "Upload the photo again." });
  }
  out.push(...pageSizeIssues(cfg));
  if (Math.abs(root.width / k - cfg.width * CSS_PX_PER_IN) > 1) out.push({ level: "error", title: "Rendered size is wrong", detail: "The preview doesn't match the chosen page size. Reload and try again." });
  return out;
}

/** Condensed or decorative faces that are hard to read for critical call numbers. */
export const HARD_TO_READ = new Set(["Oswald", "Pacifico", "Lobster", "Dancing Script", "Bebas Neue", "Caveat"]);
/** ADA 703.5 rule of thumb: visual characters need at least 5/8" cap height; 1" per 10 ft beyond 6 ft. */
export const MIN_CAP_IN = 0.625;
export const capHeightIn = (fontPx: number) => (fontPx * 0.7) / CSS_PX_PER_IN;

function adaIssues(els: HTMLElement[], cfg: SignConfig): Issue[] {
  const out: Issue[] = [];
  for (const el of els) {
    const part = el.dataset["txt"];
    if (part !== "title" && part !== "range") continue;
    const cs = getComputedStyle(el);
    const scale = cfg.layout?.[part]?.s ?? 1;
    const cap = capHeightIn(parseFloat(cs.fontSize) * scale);
    if (cap < MIN_CAP_IN) out.push({ level: "warn", title: `ADA: ${NAMES[part]} letters are small`, detail: `Capital letters are about ${cap.toFixed(2)}" tall. ADA signs need at least 5/8" (0.63"). Raise its size on the Style tab.` });
    const fam = cs.fontFamily.split(",")[0]!.trim().replace(/^["']|["']$/g, "");
    if (part === "range" && HARD_TO_READ.has(fam)) out.push({ level: "warn", title: "ADA: call-number font is condensed or decorative", detail: `${fam} is harder to read at a distance. ADA guidance favors plain sans-serif fonts such as Inter or DM Sans.` });
  }
  const ratio = contrastRatio(cfg.palette.text, cfg.palette.background);
  if (ratio < 3) out.push({ level: "warn", title: "ADA: low contrast", detail: `Text and background contrast is ${ratio}:1. Aim for at least 3:1 for large sign text (about a 70% light-reflectance difference for fabricated signs).` });
  return out;
}
