import { describe, expect, it } from "vitest";
import { tileSheets, bestTiling, syncStyle, hardwareZones, manifestCsv } from "./production";
import { splitShelflist, cascadeEnd, compareCall, parseShelflist } from "./shelflist";
import { opacUrl } from "./opac";
import { toBraille2 } from "./print";
import { DEFAULT_CONFIG } from "./presets";

describe("poster tiling", () => {
  it("splits a 12x18 sign onto letter sheets with overlap", () => {
    const t = bestTiling(12, 18, 8.5, 11, 0.5);
    expect(t.tiles.length).toBe(4);
    const cols = t.tiles.filter((x) => x.row === 0);
    expect(cols[1]!.sx).toBeCloseTo(cols[0]!.sw - 0.5);
    for (const x of t.tiles) { expect(x.sx + x.sw).toBeLessThanOrEqual(12 + 1e-9); expect(x.sy + x.sh).toBeLessThanOrEqual(18 + 1e-9); }
  });
  it("covers the full sign", () => {
    const t = tileSheets(18, 24, 11, 17);
    expect(Math.max(...t.map((x) => x.sx + x.sw))).toBeCloseTo(18);
    expect(Math.max(...t.map((x) => x.sy + x.sh))).toBeCloseTo(24);
  });
  it("uses one sheet when the sign fits", () => { expect(tileSheets(8, 10, 8.5, 11, 0.5, 0.25).length).toBe(1); });
});

describe("hardware zones", () => {
  it("bottom channel covers the lowest 0.75 inch", () => { expect(hardwareZones("channel-bottom", 12, 18)).toEqual([{ x: 0, y: 17.25, w: 12, h: 0.75 }]); });
});

describe("shelflist splitter", () => {
  const items = ["001.4", "005.1", "100", "158.1", "200", "301", "305.8", "398.2"].map((call) => ({ call, count: 10 }));
  it("splits into balanced spans in call-number order", () => {
    const s = splitShelflist([...items].reverse(), 4);
    expect(s.map((x) => x.count)).toEqual([20, 20, 20, 20]);
    expect(s[0]).toMatchObject({ start: "001.4", end: "005.1" });
    expect(s[3]).toMatchObject({ start: "305.8", end: "398.2" });
  });
  it("sorts Dewey numerically, not as text", () => { expect(compareCall("98", "100")).toBeLessThan(0); });
  it("editing an end updates the next start", () => {
    const s = cascadeEnd(splitShelflist(items, 4), 0, "099");
    expect(s[0]!.end).toBe("099"); expect(s[1]!.start).toBe("099");
  });
  it("reads call number and count columns", () => { expect(parseShelflist("Call Number,Items\n641.5,3\n")).toEqual([{ call: "641.5", count: 3 }]); });
});

describe("style sync", () => {
  it("copies style and keeps wording", () => {
    const from = { ...DEFAULT_CONFIG, palette: { primary: "#111111", accent: "#222222", text: "#333333", background: "#ffffff" }, headingFont: "Oswald" };
    const to = { ...DEFAULT_CONFIG, title: "HOLDS", range: "A – Z", aisle: "AISLE 9" };
    const r = syncStyle(from, to);
    expect(r.palette.primary).toBe("#111111"); expect(r.headingFont).toBe("Oswald");
    expect(r.title).toBe("HOLDS"); expect(r.range).toBe("A – Z"); expect(r.aisle).toBe("AISLE 9");
  });
});

describe("catalog QR links", () => {
  it("builds an encoded search URL", () => { expect(opacUrl("koha", "https://catalog.lib.org/", "FIC A")).toBe("https://catalog.lib.org/cgi-bin/koha/opac-search.pl?q=FIC%20A"); });
});

describe("grade 2 braille", () => {
  it("uses whole-word and group contractions", () => { expect(toBraille2("the")).toBe("⠮"); expect(toBraille2("and for")).toBe("⠯⠀⠿"); expect(toBraille2("church")).toBe("⠡⠥⠗⠡"); });
});

describe("manifest", () => {
  it("lists one row per sign plus a header", () => { expect(manifestCsv([{ id: "a", name: "A", savedAt: 0, config: DEFAULT_CONFIG }]).split("\n").length).toBe(2); });
});
