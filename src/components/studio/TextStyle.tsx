import { FONTS, fontStack } from "@/lib/signage/fonts";

/** Font + color controls for one text element. An empty value means "use the sign's default". */
export function TextStyleControls({ font, color, fallbackColor, onChange, extraFonts = [] }: {
  font?: string | undefined; color?: string | undefined; fallbackColor: string;
  onChange: (p: { font?: string | undefined; color?: string | undefined }) => void;
  extraFonts?: { v: string; l: string }[];
}) {
  return (
    <div className="flex items-center gap-1">
      <select aria-label="Text font" value={font ?? ""} onChange={(e) => onChange({ font: e.target.value || undefined })} className="min-w-0 flex-1 rounded border border-border bg-card px-1 py-1 text-xs" style={font && !extraFonts.some((x) => x.v === font) ? { fontFamily: fontStack(font) } : undefined}>
        {extraFonts.length === 0 && <option value="">Default font</option>}
        {extraFonts.map((x) => <option key={x.v} value={x.v}>{x.l}</option>)}
        {FONTS.map((f) => <option key={f} value={f} style={{ fontFamily: fontStack(f) }}>{f}</option>)}
      </select>
      <input aria-label="Text color" type="color" value={color ?? fallbackColor} onChange={(e) => onChange({ color: e.target.value })} className="h-7 w-9 shrink-0 cursor-pointer rounded border border-border bg-transparent" />
      {color && <button type="button" className="shrink-0 text-[11px] text-muted-foreground underline hover:text-foreground" onClick={() => onChange({ color: undefined })}>Reset</button>}
    </div>
  );
}

export const CUSTOM_FONT_BASE = [{ v: "heading", l: "Heading font" }, { v: "body", l: "Body font" }];
