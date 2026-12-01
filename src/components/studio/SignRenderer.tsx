import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { placeOverlays, type Rect } from "@/lib/signage/placement";
import { ArrowLeft, ArrowRight, ArrowUp, ArrowDown, ArrowLeftRight, BookOpen, type LucideIcon } from "lucide-react";
import { ICON_MAP } from "@/lib/signage/icons";
import type { SignConfig } from "@/lib/signage/types";
import { fontStack } from "@/lib/signage/fonts";
import qrcode from "qrcode-generator";
import { toBraille, toBraille2 } from "@/lib/signage/print";
import { CSS_PX_PER_IN } from "@/lib/signage/size";
import { arcGeometry } from "@/lib/signage/layout";
import { bookRangeColumns } from "@/lib/signage/presets";

export { ICON_MAP } from "@/lib/signage/icons";
const ARROWS: Record<string, LucideIcon> = { left: ArrowLeft, right: ArrowRight, up: ArrowUp, down: ArrowDown, both: ArrowLeftRight };

function hexA(hex: string, a: number) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export const SignRenderer = forwardRef<HTMLDivElement, { cfg: SignConfig }>(function SignRenderer({ cfg }, ref) {
  const W = cfg.width * CSS_PX_PER_IN, H = cfg.height * CSS_PX_PER_IN;
  const u = Math.min(W, H) / 100;
  const pad = cfg.padding * CSS_PX_PER_IN * 0.6;
  const p = cfg.palette;
  const Icon = ICON_MAP[cfg.icon] ?? BookOpen;
  const ArrowI = cfg.arrow !== "none" ? ARROWS[cfg.arrow] : undefined;
  const head = fontStack(cfg.headingFont), body = fontStack(cfg.bodyFont);
  const narrow = W / H < 0.45;
  const titleSize = u * (narrow ? 11 : 9) * cfg.titleScale;
  const rangeSize = u * (narrow ? 15 : 13) * cfg.rangeScale;
  const bodySize = u * (narrow ? 5 : 3.6) * cfg.bodyScale;
  const ta = cfg.align;
  const items = ta === "left" ? "flex-start" : ta === "right" ? "flex-end" : "center";
  const frameW = { none: 0, thin: u * 0.6, thick: u * 1.8, double: u * 0.6 }[cfg.frame];
  const isHidden = (n: string) => !!cfg.layout?.[n]?.hidden;
  const tx = (n: string, baseRotate = 0): CSSProperties => {
    const l = cfg.layout?.[n];
    return { transform: `translate(${(l?.x ?? 0) * CSS_PX_PER_IN}px, ${(l?.y ?? 0) * CSS_PX_PER_IN}px) scale(${l?.s ?? 1}) rotate(${(l?.r ?? 0) + baseRotate}deg)`, transformOrigin: "center" };
  };
  const tf = (n: string): CSSProperties => ({ position: "relative", zIndex: 4, ...tx(n) });
  const Part = (n: string, style: CSSProperties, children?: ReactNode) => isHidden(n) ? null : <div style={{ ...style, ...tf(n) }} data-part={n}>{children}</div>;
  const D = (n: string, style: CSSProperties, baseRotate = 0) => isHidden(n) ? null : <div style={{ position: "absolute", ...style, ...tx(n, baseRotate) }} data-part={n} />;
  const ov = (n?: string): CSSProperties => { const l = n ? cfg.layout?.[n] : undefined; return { ...(l?.font ? { fontFamily: fontStack(l.font) } : {}), ...(l?.color ? { color: l.color } : {}) }; };
  const bx = (n?: string): CSSProperties => { const l = n ? cfg.layout?.[n] : undefined; return { ...(l?.bw ? { width: l.bw * CSS_PX_PER_IN, maxWidth: "none", boxSizing: "border-box", overflowWrap: "break-word", flexShrink: 0 } : {}), ...(l?.bh ? { minHeight: l.bh * CSS_PX_PER_IN, boxSizing: "border-box" } : {}) }; };
  const T = (s0: CSSProperties, c: ReactNode, n?: string) => {
    if (n && isHidden(n)) return null;
    const s: CSSProperties = { ...s0, whiteSpace: "pre-wrap", ...ov(n), ...bx(n) };
    const curve = n ? cfg.layout?.[n]?.curve : 0;
    if (n && curve && typeof c === "string") return <div style={{ ...tf(n), display: "flex", justifyContent: "center", ...ov(n) }} data-part={n} data-txt={n}><CurvedText text={c} style={s} deg={curve} /></div>;
    return <div style={{ ...s, ...(n ? tf(n) : {}) }} data-txt={n} data-part={n}>{c}</div>;
  };

  const root: CSSProperties = { width: W, height: H, position: "relative", overflow: "hidden", background: p.background, color: p.text, fontFamily: body, boxSizing: "border-box", direction: cfg.dir ?? "ltr" };
  const bgImg = cfg.image ? (
    <div style={{ position: "absolute", inset: cfg.blur ? -cfg.blur * 2 : 0, backgroundImage: `url(${cfg.image})`, backgroundSize: cfg.imageFit === "tile" ? `${u * 30}px` : cfg.imageFit, backgroundRepeat: cfg.imageFit === "tile" ? "repeat" : "no-repeat", backgroundPosition: cfg.focal, filter: cfg.blur ? `blur(${cfg.blur}px)` : undefined }} />
  ) : null;
  const tint = cfg.image ? <div style={{ position: "absolute", inset: 0, background: hexA(cfg.tint, cfg.tintOpacity) }} /> : null;
  const frame = cfg.frame !== "none" ? D("frame", { inset: u * 2, border: `${frameW}px solid ${p.accent}`, outline: cfg.frame === "double" ? `${u * 0.6}px solid ${p.accent}` : undefined, outlineOffset: u * 1.2, zIndex: 2 }) : null;

  const header = cfg.showHeader && cfg.header ? T({ fontFamily: head, fontWeight: 700, letterSpacing: "0.14em", fontSize: bodySize * 0.8, textTransform: "uppercase" }, cfg.header, "header") : null;
  const title1 = T({ fontFamily: head, fontWeight: 800, fontSize: titleSize, lineHeight: 1.02, letterSpacing: "-0.01em", textAlign: ta }, cfg.title, "title");
  const titleEl = cfg.titleAlt ? <div style={{ display: "flex", flexDirection: "column", alignItems: items, gap: u * 0.8 }}>{title1}{T({ fontFamily: head, fontWeight: 500, fontStyle: "italic", fontSize: titleSize * 0.5, lineHeight: 1.1, textAlign: ta, opacity: 0.9 }, cfg.titleAlt, "title2")}</div> : title1;
  const rangeEl = T({ fontFamily: body, fontWeight: 800, fontSize: rangeSize, lineHeight: 1, letterSpacing: "-0.02em", textAlign: ta, whiteSpace: "pre-wrap" }, cfg.range, "range");
  const subEl = cfg.subRanges ? T({ fontSize: bodySize, lineHeight: 1.45, whiteSpace: "pre-line", textAlign: ta, opacity: 0.9 }, cfg.subRanges, "sub") : null;
  const zoneEl = cfg.showZone && cfg.zone ? T({ fontSize: bodySize * 0.85, fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase" }, cfg.zone, "zone") : null;
  const aisleEl = cfg.showAisle && cfg.aisle ? cfg.aisle : null;
  const footerEl = cfg.footer ? T({ fontSize: bodySize * 0.8, opacity: 0.85, textAlign: ta }, cfg.footer, "footer") : null;
  const arrowEl = (size: number, color: string) => (ArrowI && !isHidden("arrow") ? <div data-part="arrow" style={{ display: "flex", ...tf("arrow") }}><ArrowI size={size} color={color} strokeWidth={2.4} /></div> : null);
  const iconEl = (size: number, color: string) => {
    if (!cfg.showIcon || isHidden("icon")) return null;
    const custom = cfg.icon === "custom" && cfg.customIcon;
    return <div data-part="icon" style={{ display: "flex", ...tf("icon") }}>{custom ? <img src={cfg.customIcon!} alt="" style={{ width: size, height: size, objectFit: "contain", display: "block" }} /> : <Icon size={size} color={color} strokeWidth={1.8} />}</div>;
  };
  const col = (gap: number): CSSProperties => ({ display: "flex", flexDirection: "column", alignItems: items, gap, textAlign: ta });

  let content: ReactNode;
  switch (cfg.template) {
    case "civic":
      content = (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", zIndex: 3 }}>
          <div style={{ position: "relative", color: p.background, padding: `${pad * 0.7}px ${pad}px`, ...col(u * 2) }}>
            {D("header-band", { inset: 0, background: p.primary, zIndex: 0 })}
            {header}
            <div style={{ display: "flex", alignItems: "center", gap: u * 3, justifyContent: items, position: "relative", zIndex: 4 }}>{iconEl(titleSize * 0.9, p.accent)}{titleEl}</div>
          </div>
          {Part("accent-bar", { width: "100%", height: u * 2, background: p.accent, flexShrink: 0 })}
          <div style={{ flex: 1, padding: pad, ...col(u * 4), justifyContent: "center" }}>
            {aisleEl && T({ fontFamily: head, fontWeight: 700, fontSize: bodySize, letterSpacing: "0.2em", color: p.primary }, aisleEl, "aisle")}
            <div style={{ color: p.primary }}>{rangeEl}</div>
            {subEl}
            {arrowEl(rangeSize * 0.9, p.accent)}
          </div>
          <div style={{ padding: `${pad * 0.5}px ${pad}px`, ...col(u) }}>
            {Part("footer-rule", { width: "100%", height: u * 0.4, background: hexA(p.text, 0.2), flexShrink: 0 })}
            {zoneEl}{footerEl}
          </div>
        </div>
      );
      break;
    case "editorial":
      content = (
        <div style={{ position: "absolute", inset: 0, zIndex: 3 }}>
          {D("outer-frame", { inset: u * 3, border: `${u * 0.5}px solid ${p.primary}`, zIndex: 0 })}
          {D("inner-frame", { inset: u * 4.2, border: `${u * 0.2}px solid ${p.accent}`, zIndex: 0 })}
          <div style={{ position: "absolute", inset: u * 4.2, padding: pad, ...col(u * 3.5), justifyContent: "center", boxSizing: "border-box", zIndex: 3 }}>
            {header && <div style={{ color: p.primary }}>{header}</div>}
            {iconEl(titleSize * 0.8, p.accent)}
            <div style={{ color: p.primary, fontStyle: "italic" }}>{titleEl}</div>
            {Part("title-rule", { width: u * 30, height: u * 0.4, background: p.accent, flexShrink: 0 })}
            {rangeEl}
            {Part("range-rule", { width: u * 12, height: u * 0.4, background: p.accent, flexShrink: 0 })}
            {subEl}
            {aisleEl && T({ fontFamily: head, fontSize: bodySize, letterSpacing: "0.25em", color: p.primary }, aisleEl, "aisle")}
            {arrowEl(rangeSize * 0.7, p.primary)}
            <div style={{ marginTop: "auto", ...col(u) }}>{zoneEl}{footerEl}</div>
          </div>
        </div>
      );
      break;
    case "wayfinding": {
      const bar = Math.max(W * 0.28, u * 22);
      content = (
        <div style={{ position: "absolute", inset: 0, display: "flex", zIndex: 3 }}>
          {D("side-bar", { left: 0, top: 0, bottom: 0, width: bar, background: p.primary, zIndex: 0 })}
          <div style={{ position: "relative", zIndex: 3, width: bar, color: p.background, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", padding: `${pad}px ${u * 2}px`, boxSizing: "border-box" }}>
            {iconEl(bar * 0.4, p.accent)}
            {aisleEl && !isHidden("aisle") && <div style={{ textAlign: "center", fontFamily: head, whiteSpace: "pre-wrap", ...tf("aisle"), ...ov("aisle") }} data-txt="aisle" data-part="aisle">
              <div style={{ fontSize: bar * 0.11, letterSpacing: "0.2em", fontWeight: 600 }}>{aisleEl.replace(/[\d\s]+$/, "") || "AISLE"}</div>
              <div style={{ fontSize: bar * 0.55, fontWeight: 800, lineHeight: 1, color: p.accent }}>{aisleEl.match(/\d+/)?.[0] ?? aisleEl}</div>
            </div>}
            {arrowEl(bar * 0.55, p.background)}
          </div>
          <div style={{ flex: 1, padding: pad, ...col(u * 4), justifyContent: "space-between" }}>
            {header}
            <div style={col(u * 4)}>
              <div style={{ color: p.primary }}>{titleEl}</div>
              {Part("wayfinding-rule", { width: u * 14, height: u * 1.2, background: p.accent, flexShrink: 0 })}
              {rangeEl}
              {subEl}
            </div>
            <div style={col(u)}>{zoneEl}{footerEl}</div>
          </div>
        </div>
      );
      break;
    }
    case "playful":
      content = (
        <div style={{ position: "absolute", inset: 0, zIndex: 3 }}>
          {D("circle", { width: u * 60, height: u * 60, borderRadius: "50%", background: p.accent, top: -u * 22, right: -u * 18, opacity: 0.9, zIndex: 0 })}
          {D("square", { width: u * 45, height: u * 45, borderRadius: u * 10, background: hexA(p.primary, 0.15), bottom: -u * 12, left: -u * 10, zIndex: 0 }, 18)}
          {D("dot", { width: u * 14, height: u * 14, borderRadius: "50%", background: p.primary, bottom: u * 30, right: u * 8, opacity: 0.25, zIndex: 0 })}
          <div style={{ position: "relative", zIndex: 3, height: "100%", padding: pad, boxSizing: "border-box", ...col(u * 4), justifyContent: "center" }}>
            {header && <div style={{ color: p.primary }}>{header}</div>}
            {cfg.showIcon && <div style={{ position: "relative", borderRadius: "50%", padding: u * 4, display: "flex" }}>
              {!isHidden("icon-badge") && D("icon-badge", { inset: 0, background: p.primary, borderRadius: "50%", zIndex: 0 })}
              {iconEl(titleSize, p.accent)}
            </div>}
            <div style={{ color: p.primary }}>{titleEl}</div>
            <div style={{ position: "relative", color: p.background, borderRadius: u * 6, padding: `${u * 3}px ${u * 6}px` }}>
              {D("range-badge", { inset: 0, background: p.primary, borderRadius: u * 6, boxShadow: `0 ${u}px 0 ${p.accent}`, zIndex: 0 })}
              {rangeEl}
            </div>
            {subEl}
            <div style={{ display: "flex", gap: u * 3, alignItems: "center" }}>
              {aisleEl && !isHidden("aisle") && <div data-txt="aisle" data-part="aisle" style={{ ...tf("aisle"), border: `${u * 0.6}px solid ${p.primary}`, borderRadius: 999, padding: `${u}px ${u * 4}px`, fontWeight: 700, fontSize: bodySize, fontFamily: head, color: p.primary, whiteSpace: "pre-wrap", ...ov("aisle") }}>{aisleEl}</div>}
              {arrowEl(rangeSize * 0.7, p.primary)}
            </div>
            {zoneEl}{footerEl}
          </div>
        </div>
      );
      break;
    case "overlay":
      content = (
        <div style={{ position: "absolute", inset: 0, zIndex: 3 }}>
          {D("scrim", { inset: 0, background: cfg.image ? `linear-gradient(to top, ${hexA(p.primary, 0.75)}, transparent 60%)` : `linear-gradient(160deg, ${p.primary}, ${p.accent})`, zIndex: 0 })}
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: pad, boxSizing: "border-box", zIndex: 3 }}>
            <div style={{ position: "relative", borderRadius: u * 3, padding: pad * 0.8, ...col(u * 3) }}>
              {D("glass-card", { inset: 0, background: hexA(p.background, 0.82), backdropFilter: "blur(8px)", borderRadius: u * 3, zIndex: 0 })}
              {Part("card-accent", { width: "100%", height: u * 1.2, background: p.accent, flexShrink: 0 })}
              {header && <div style={{ color: p.primary }}>{header}</div>}
              <div style={{ display: "flex", alignItems: "center", gap: u * 3 }}>{iconEl(titleSize * 0.8, p.accent)}<div style={{ color: p.primary }}>{titleEl}</div></div>
              {rangeEl}
              {subEl}
              <div style={{ display: "flex", gap: u * 4, alignItems: "center" }}>
                {aisleEl && T({ fontFamily: head, fontWeight: 700, fontSize: bodySize, letterSpacing: "0.2em", color: p.primary }, aisleEl, "aisle")}
                {arrowEl(rangeSize * 0.6, p.primary)}
              </div>
              {zoneEl}{footerEl}
            </div>
          </div>
        </div>
      );
      break;
    case "book-adult": case "book-teens": case "book-kids": case "book-media": case "book-special": {
      const svgPart = (n: string, paths: ReactNode) => isHidden(n) ? null : (
        <div data-part={n} style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 0, ...tx(n) }}>
          <svg width={W} height={H} viewBox="0 0 1544 2000" preserveAspectRatio="none" style={{ display: "block" }}>{paths}</svg>
        </div>);
      const cols = bookRangeColumns(cfg.range);
      const label = cfg.title;
      const colW = cols.length > 1 ? W * 0.42 : W * 0.8;
      const big = Math.min(rangeSize * 1.25, colW / Math.max(3, ...cols.map((c) => c.length * 0.62)));
      content = (
        <div style={{ position: "absolute", inset: 0, zIndex: 3 }}>
          {svgPart("book-top", <g style={{ pointerEvents: "auto" }}>
            <path d="M25 26 H1518 V468 Q890 290 25 568 Z" fill={p.primary} />
            <path d="M1230 26 H1518 V182 Q700 170 25 568 Q500 160 1230 26 Z" fill={p.accent} />
            <path d="M1518 182 V468 Q890 280 70 543 Q700 200 1518 182 Z" fill={p.text} />
          </g>)}
          {svgPart("book-wings", <path style={{ pointerEvents: "auto" }} d="M25 1380 Q450 1340 770 1615 Q1090 1340 1518 1380 V1447 Q1100 1400 770 1615 Q440 1400 25 1447 Z" fill={p.accent} />)}
          {svgPart("book-band", <path style={{ pointerEvents: "auto" }} d="M25 1493 Q450 1430 770 1625 Q1090 1430 1518 1493 V1952 H25 Z" fill={p.primary} />)}
          {cols.length > 1 && D("book-divider", { left: W / 2 - u * 0.8, width: u * 1.6, top: H * 0.278, height: H * 0.4, background: p.primary, zIndex: 1 })}
          {cols.length > 0 && !isHidden("range") && <div data-part="range" data-txt="range" style={{ position: "absolute", left: 0, right: 0, top: H * 0.3, height: H * 0.36, display: "flex", justifyContent: "space-around", alignItems: "center", zIndex: 4, color: p.text, ...tx("range"), ...ov("range"), ...bx("range") }}>
            {cols.map((c, i) => <div key={i} style={{ width: colW, textAlign: "center", fontFamily: head, fontWeight: 800, lineHeight: 1 }}>
              {!isHidden("title") && <div style={{ fontSize: big * 0.42, marginBottom: big * 0.3, whiteSpace: "pre-wrap", overflowWrap: "break-word", ...ov("title") }}>{label}</div>}
              <div style={{ fontSize: big, whiteSpace: "pre-wrap", overflowWrap: "break-word" }}>{c}</div>
            </div>)}
          </div>}
          <div style={{ position: "absolute", left: 0, right: 0, top: H * 0.8, height: H * 0.15, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 4 }}>
            {T({ fontFamily: head, fontWeight: 800, fontSize: titleSize * 1.15, color: p.background, textAlign: "center", lineHeight: 1 }, cfg.title, "title")}
          </div>
        </div>
      );
      break;
    }
    case "minimal":
      content = (
        <div style={{ position: "absolute", inset: 0, zIndex: 3, padding: pad, boxSizing: "border-box", display: "flex", flexDirection: "column" }}>
          {D("swiss-block", { left: 0, top: 0, width: W * 0.08, height: H * 0.32, background: p.primary, zIndex: 0 })}
          <div style={{ position: "relative", zIndex: 3, marginLeft: W * 0.06, display: "flex", flexDirection: "column", gap: u * 3, height: "100%" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: u * 2 }}>{header}{iconEl(titleSize * 0.6, p.primary)}</div>
            {Part("swiss-rule", { width: "100%", height: Math.max(1, u * 0.15), background: p.text, opacity: 0.6, flexShrink: 0 })}
            <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: u * 3, alignItems: items, textAlign: ta }}>
              <div style={{ color: p.primary }}>{titleEl}</div>
              {rangeEl}
              {subEl}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: `${Math.max(1, u * 0.15)}px solid ${hexA(p.text, 0.5)}`, paddingTop: u * 2 }}>
              {aisleEl && T({ fontFamily: head, fontWeight: 700, fontSize: bodySize, letterSpacing: "0.2em", color: p.accent }, aisleEl, "aisle")}
              {arrowEl(rangeSize * 0.6, p.text)}
            </div>
            <div style={col(u)}>{zoneEl}{footerEl}</div>
          </div>
        </div>
      );
      break;
    case "ada":
      content = (
        <div style={{ position: "absolute", inset: 0, zIndex: 3, background: p.primary, color: "#FFFFFF", padding: pad, boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", gap: u * 3, textAlign: "center" }}>
          {header}
          <div style={{ position: "relative", padding: `${u * 3}px ${u * 7}px`, borderRadius: u * 3 }}>
            {D("ada-badge", { inset: 0, background: p.accent, borderRadius: u * 3, zIndex: 0 })}
            {aisleEl && T({ fontFamily: head, fontWeight: 900, fontSize: rangeSize * 0.9, lineHeight: 1, color: p.primary, textTransform: "uppercase" }, aisleEl, "aisle")}
          </div>
          {iconEl(titleSize * 0.9, p.accent)}
          {T({ fontFamily: head, fontWeight: 800, fontSize: titleSize, lineHeight: 1.05, textAlign: "center", textTransform: "uppercase" }, cfg.title, "title")}
          {cfg.titleAlt && T({ fontFamily: head, fontWeight: 600, fontSize: titleSize * 0.55, textAlign: "center" }, cfg.titleAlt, "title2")}
          <div style={{ color: p.accent }}>{T({ fontFamily: head, fontWeight: 900, fontSize: rangeSize, lineHeight: 1, textAlign: "center" }, cfg.range, "range")}</div>
          {subEl}
          {arrowEl(rangeSize * 1.2, "#FFFFFF")}
          <div style={{ marginTop: "auto", width: "100%", ...col(u * 2), alignItems: "center" }}>
            {zoneEl}{footerEl}
            {Part("braille-zone", { width: "60%", height: H * 0.08, border: `${u * 0.4}px dashed ${hexA("#FFFFFF", 0.6)}`, borderRadius: u * 2, flexShrink: 0 })}
          </div>
        </div>
      );
      break;
    case "bilingual":
      content = (
        <div style={{ position: "absolute", inset: 0, zIndex: 3, padding: pad, boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", gap: u * 4, textAlign: "center" }}>
          {header && <div style={{ color: p.primary }}>{header}</div>}
          {iconEl(titleSize * 0.7, p.primary)}
          <div style={{ position: "relative", display: "flex", width: "100%", alignItems: "stretch" }}>
            {D("lang-card", { inset: 0, background: hexA(p.primary, 0.08), border: `${u * 0.5}px solid ${p.primary}`, borderRadius: u * 2, zIndex: 0 })}
            <div style={{ flex: 1, padding: u * 4, display: "flex", alignItems: "center", justifyContent: "center", color: p.primary, position: "relative", zIndex: 4 }}>{T({ fontFamily: head, fontWeight: 800, fontSize: titleSize * 0.7, lineHeight: 1.05, textAlign: "center" }, cfg.title, "title")}</div>
            {Part("lang-divider", { width: u * 0.8, alignSelf: "stretch", margin: `${u * 3}px 0`, background: p.accent, flexShrink: 0 })}
            <div style={{ flex: 1, padding: u * 4, display: "flex", alignItems: "center", justifyContent: "center", color: p.primary, position: "relative", zIndex: 4 }}>{T({ fontFamily: head, fontWeight: 800, fontSize: titleSize * 0.7, lineHeight: 1.05, textAlign: "center" }, cfg.titleAlt || "SEGUNDO IDIOMA", "title2")}</div>
          </div>
          {rangeEl}
          {subEl}
          <div style={{ display: "flex", gap: u * 4, alignItems: "center" }}>
            {aisleEl && T({ fontFamily: head, fontWeight: 700, fontSize: bodySize, letterSpacing: "0.2em", color: p.primary }, aisleEl, "aisle")}
            {arrowEl(rangeSize * 0.6, p.accent)}
          </div>
          <div style={{ marginTop: "auto", ...col(u), alignItems: "center" }}>{zoneEl}{footerEl}</div>
        </div>
      );
      break;
    case "heritage": {
      const c = u * 10, bw = u * 0.8;
      const corner = (pos: CSSProperties) => ({ width: c, height: c, borderColor: p.accent, borderStyle: "solid", borderWidth: 0, ...pos });
      content = (
        <div style={{ position: "absolute", inset: 0, zIndex: 3 }}>
          {!isHidden("filigree") && <div data-part="filigree" style={{ position: "absolute", inset: u * 3, zIndex: 0, border: `${u * 0.25}px solid ${hexA(p.primary, 0.5)}`, ...tx("filigree") }}>
            <div style={{ position: "absolute", top: -bw, left: -bw, ...corner({ borderTopWidth: bw, borderLeftWidth: bw, borderTopLeftRadius: c }) }} />
            <div style={{ position: "absolute", top: -bw, right: -bw, ...corner({ borderTopWidth: bw, borderRightWidth: bw, borderTopRightRadius: c }) }} />
            <div style={{ position: "absolute", bottom: -bw, left: -bw, ...corner({ borderBottomWidth: bw, borderLeftWidth: bw, borderBottomLeftRadius: c }) }} />
            <div style={{ position: "absolute", bottom: -bw, right: -bw, ...corner({ borderBottomWidth: bw, borderRightWidth: bw, borderBottomRightRadius: c }) }} />
          </div>}
          <div style={{ position: "absolute", inset: u * 6, padding: pad, boxSizing: "border-box", ...col(u * 3.5), justifyContent: "center", fontVariant: "small-caps", zIndex: 3 }}>
            {header && <div style={{ color: p.primary }}>{header}</div>}
            {iconEl(titleSize * 0.7, p.accent)}
            <div style={{ color: p.primary }}>{titleEl}</div>
            {Part("heritage-rule", { width: u * 36, height: u * 1.4, borderTop: `${u * 0.3}px solid ${p.accent}`, borderBottom: `${u * 0.3}px solid ${p.accent}`, flexShrink: 0 })}
            {rangeEl}
            {subEl}
            {aisleEl && T({ fontFamily: head, fontSize: bodySize, letterSpacing: "0.25em", color: p.primary }, aisleEl, "aisle")}
            {arrowEl(rangeSize * 0.6, p.primary)}
            <div style={{ marginTop: "auto", ...col(u) }}>{zoneEl}{footerEl}</div>
          </div>
        </div>
      );
      break;
    }
    case "ribbon": {
      const rb = Math.max(W * 0.14, u * 12);
      content = (
        <div style={{ position: "absolute", inset: 0, zIndex: 3, display: "flex" }}>
          {D("ribbon", { left: 0, top: 0, bottom: 0, width: rb, background: `linear-gradient(${p.primary}, ${p.primary} 75%, ${p.accent} 75%)`, zIndex: 0 })}
          <div style={{ position: "relative", zIndex: 3, width: rb, display: "flex", alignItems: "center", justifyContent: "center", color: p.background }}>
            {aisleEl && T({ fontFamily: head, fontWeight: 800, fontSize: rb * 0.45, letterSpacing: "0.1em", writingMode: "vertical-rl", transform: "rotate(180deg)", whiteSpace: "nowrap" }, aisleEl, "aisle")}
          </div>
          <div style={{ flex: 1, padding: pad, ...col(u * 4), justifyContent: "space-between" }}>
            <div style={col(u * 2)}>{header}{iconEl(titleSize * 0.8, p.accent)}</div>
            <div style={col(u * 4)}><div style={{ color: p.primary }}>{titleEl}</div>{rangeEl}{subEl}{arrowEl(rangeSize * 0.8, p.accent)}</div>
            <div style={col(u)}>{zoneEl}{footerEl}</div>
          </div>
        </div>
      );
      break;
    }
    case "strip": {
      const f = Math.min(W, H) / 100;
      const centerWidth = W * 0.59 - f * 8;
      const fitText = (text: string, desired: number) => Math.min(desired, centerWidth / Math.max(1, ...text.split("\n").map((line) => line.length * 0.65)));
      content = (
        <div style={{ position: "absolute", inset: 0, zIndex: 3, display: "flex", alignItems: "stretch" }}>
          <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center", gap: f * 3, padding: `0 ${f * 4}px`, width: W * 0.28, flexShrink: 0, boxSizing: "border-box", color: p.background }}>
            {D("strip-band", { inset: 0, background: p.primary, zIndex: 0 })}
            {iconEl(Math.min(f * 25, W * 0.07), p.accent)}
            {aisleEl && T({ fontFamily: head, fontWeight: 800, fontSize: Math.min(f * 16, W * 0.14 / Math.max(1, aisleEl.length * 0.65)), lineHeight: 1 }, aisleEl, "aisle")}
          </div>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: `0 ${f * 4}px`, gap: f * 3, minWidth: 0 }}>
            <div style={{ color: p.primary }}>{T({ fontFamily: head, fontWeight: 800, fontSize: fitText(cfg.title, f * 20) * cfg.titleScale, lineHeight: 1 }, cfg.title, "title")}</div>
            {T({ fontFamily: body, fontWeight: 800, fontSize: fitText(cfg.range, f * 30) * cfg.rangeScale, lineHeight: 1 }, cfg.range, "range")}
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: W * 0.13, flexShrink: 0, background: p.accent }}>{arrowEl(Math.min(f * 40, W * 0.09), p.primary)}</div>
        </div>
      );
      break;
    }
    case "blank":
      content = null;
      break;
  }
  const customEls = (cfg.elements ?? []).map((e) => {
    if (isHidden(e.id)) return null;
    const box: CSSProperties = { position: "absolute", left: e.x0 * CSS_PX_PER_IN, top: e.y0 * CSS_PX_PER_IN, width: e.w * CSS_PX_PER_IN, zIndex: 5, ...tx(e.id) };
    const h = e.h * CSS_PX_PER_IN;
    if (e.kind === "text") {
      const s: CSSProperties = { fontFamily: e.font === "body" ? body : !e.font || e.font === "heading" ? head : fontStack(e.font), fontWeight: e.bold ? 800 : 400, fontSize: h * 0.8, lineHeight: 1.1, color: e.color, textAlign: ta, whiteSpace: "pre-wrap" };
      const curve = cfg.layout?.[e.id]?.curve;
      Object.assign(box, bx(e.id));
      return <div key={e.id} style={{ ...box, ...(curve ? { display: "flex", justifyContent: "center", color: e.color } : s) }} data-part={e.id} data-txt={e.id}>{curve ? <CurvedText text={e.text ?? ""} style={s} deg={curve} /> : e.text}</div>;
    }
    if (e.kind === "icon") { const I = ICON_MAP[e.icon ?? ""] ?? BookOpen; return <div key={e.id} style={{ ...box, display: "flex", justifyContent: "center" }} data-part={e.id}><I size={Math.min(e.w, e.h) * CSS_PX_PER_IN} color={e.color} strokeWidth={1.8} /></div>; }
    return <div key={e.id} style={{ ...box, height: h, background: e.color, borderRadius: e.kind === "circle" ? "50%" : e.kind === "line" ? h / 2 : 0 }} data-part={e.id} />;
  });

  const rootRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => rootRef.current as HTMLDivElement);
  const qrRef = useRef<HTMLDivElement>(null), brRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ qr?: Rect | undefined; br?: Rect | undefined; overlap: boolean }>({ overlap: false });
  const showBr = !!(cfg.braille && cfg.range) && !isHidden("braille");
  const rawQr = cfg.qr?.trim() ?? "", qrText = isHidden("qr") ? "" : rawQr;
  useLayoutEffect(() => {
    const el = rootRef.current; if (!el || (!showBr && !qrText)) { setPos({ overlap: false }); return; }
    const box = el.getBoundingClientRect(); const k = box.width / W || 1;
    const obstacles: Rect[] = [];
    el.querySelectorAll("[data-txt]").forEach((t) => {
      const r = document.createRange(); r.selectNodeContents(t);
      for (const c of r.getClientRects()) if (c.width && c.height) obstacles.push({ x: (c.left - box.left) / k, y: (c.top - box.top) / k, w: c.width / k, h: c.height / k });
    });
    const items = [qrText ? qrRef.current : null, showBr ? brRef.current : null];
    const sizes = items.filter(Boolean).map((n) => ({ w: n!.offsetWidth, h: n!.offsetHeight }));
    const placed = placeOverlays(W, H, u * 4, u * 1.5, obstacles, sizes);
    let i = 0; const next = { qr: qrText ? placed[i++] : undefined, br: showBr ? placed[i++] : undefined, overlap: placed.some((p) => p.overlap) };
    setPos((p) => (JSON.stringify(p) === JSON.stringify(next) ? p : next));
  }, [cfg, W, H, u, showBr, qrText]);
  const at = (r: Rect | undefined, n: string): CSSProperties => ({ ...(r ? { position: "absolute", left: r.x, top: r.y, zIndex: 6 } : { position: "absolute", right: u * 4, bottom: u * 4, zIndex: 6, visibility: "hidden" }), ...tx(n) });

  return (
    <div ref={rootRef} style={root} data-sign data-overlap={pos.overlap ? "1" : undefined}>
      {bgImg}{tint}
      {content}
      {customEls}
      {frame}
      {showBr && <div ref={brRef} data-part="braille" style={{ ...at(pos.br, "braille"), background: "#fff", color: "#111", borderRadius: u, padding: `${u}px ${u * 2}px`, fontSize: u * 4, lineHeight: 1.1, fontFamily: "system-ui, sans-serif", maxWidth: W * 0.5, overflowWrap: "anywhere", wordBreak: "break-all" }} title="Braille reference">{cfg.brailleGrade === 2 ? toBraille2(cfg.range) : toBraille(cfg.range)}</div>}
      {qrText && <div ref={qrRef} data-part="qr" style={at(pos.qr, "qr")}><Qr text={qrText} size={Math.max(u * 14, 0.9 * CSS_PX_PER_IN)} /></div>}
    </div>
  );
});

function CurvedText({ text, style, deg }: { text: string; style: CSSProperties; deg: number }) {
  const fs = Number(style.fontSize) || 16;
  const line = text.replace(/\s*\n\s*/g, "  ·  ");
  const ls = typeof style.letterSpacing === "string" && style.letterSpacing.endsWith("em") ? parseFloat(style.letterSpacing) * fs : 0;
  const width = line.length * (fs * 0.6 + ls);
  const g = arcGeometry(width, fs, deg);
  const id = "arc-" + Math.abs(Math.round(deg * 1000 + line.length * 7 + fs));
  return (
    <svg width={g.w} height={g.h} style={{ overflow: "visible", display: "block" }}>
      <path id={id} d={g.d} fill="none" />
      <text fill="currentColor" style={{ fontFamily: style.fontFamily, fontWeight: style.fontWeight, fontSize: fs, letterSpacing: style.letterSpacing, fontStyle: style.fontStyle, textTransform: style.textTransform, opacity: style.opacity } as CSSProperties} textAnchor="middle">
        <textPath href={`#${id}`} startOffset="50%">{line}</textPath>
      </text>
    </svg>
  );
}

function Qr({ text, size }: { text: string; size: number }) {
  const q = qrcode(0, "M"); q.addData(text); q.make();
  const n = q.getModuleCount(), m = 2;
  const rects: ReactNode[] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) rects.push(<rect key={r * n + c} x={c + m} y={r + m} width={1.02} height={1.02} />);
  return <svg width={size} height={size} viewBox={`0 0 ${n + m * 2} ${n + m * 2}`} style={{ background: "#fff", display: "block" }} shapeRendering="crispEdges"><g fill="#000">{rects}</g></svg>;
}
