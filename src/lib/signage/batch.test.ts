import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "./presets";
import { bulkUpdate, matchesBatch, syncStyle, handoffSummary, manifestCsv } from "./production";
import { parseCsv, signsFromCsv } from "./csv";
import { parseShelflist, splitShelflist, validateSpans } from "./shelflist";
import { SAMPLE_AISLES, SAMPLE_SHELFLIST } from "./samples";
import type { SavedSign } from "./types";

const a: SavedSign = { id: "a", name: "Adult", savedAt: 0, config: { ...DEFAULT_CONFIG, zone: "First Floor", aisle: "ANF 01", range: "000 – 199", footer: "Ask staff" } };
const b: SavedSign = { id: "b", name: "Teen", savedAt: 0, config: { ...DEFAULT_CONFIG, zone: "Second Floor", aisle: "TEEN 01", template: "editorial", range: "A – M" } };

describe("selective style synchronization", () => {
  it("matches all saved signs", () => { expect([a, b].filter((s) => matchesBatch(s, { kind: "all", value: "" }))).toEqual([a, b]); });
  it("matches an exact Zone/Floor tag", () => { expect([a, b].filter((s) => matchesBatch(s, { kind: "zone", value: "first floor" }))).toEqual([a]); });
  it("matches an Aisle prefix", () => { expect([a, b].filter((s) => matchesBatch(s, { kind: "aisle", value: "ANF" }))).toEqual([a]); });
  it("matches the original template", () => { expect([a, b].filter((s) => matchesBatch(s, { kind: "template", value: "editorial" }))).toEqual([b]); });
  it("keeps title, ranges, aisle, arrow, icon, size and QR intact", () => {
    const to = { ...a.config, title: "Nonfiction", subRanges: "Science", arrow: "left" as const, icon: "custom", customIcon: "data:image/png;base64,test", width: 12, height: 18, qr: "https://catalog.example.org/one", layout: { title: { x: 1, y: 2 } } };
    const master = { ...b.config, layout: { title: { x: 3, y: 4 } }, headingFont: "Oswald" };
    const result = syncStyle(master, to);
    for (const key of ["title", "range", "subRanges", "aisle", "zone", "arrow", "icon", "customIcon", "width", "height", "qr"] as const) expect(result[key]).toEqual(to[key]);
    expect(result.template).toBe("editorial"); expect(result.headingFont).toBe("Oswald"); expect(result.layout?.["title"]).toEqual({ x: 3, y: 4 });
    expect(result.layout).not.toBe(master.layout);
  });
});

describe("saved-sign bulk actions", () => {
  it("updates Zone/Floor on selected signs only", () => {
    const result = bulkUpdate([a, b], new Set(["a"]), { kind: "zone", value: "Ground Floor" });
    expect(result[0]?.config.zone).toBe("Ground Floor"); expect(result[0]?.config.showZone).toBe(true); expect(result[1]).toBe(b);
  });
  it("turns arrows off without changing wording", () => {
    const result = bulkUpdate([a], new Set(["a"]), { kind: "arrow", value: "none" });
    expect(result[0]?.config.arrow).toBe("none"); expect(result[0]?.config.title).toBe(a.config.title);
  });
  it("restores a hidden arrow when a direction is applied", () => { expect(bulkUpdate([{ ...a, config: { ...a.config, layout: { arrow: { x: 0, y: 0, hidden: true } } } }], new Set(["a"]), { kind: "arrow", value: "left" })[0]?.config.layout?.["arrow"]?.hidden).toBe(false); });
  it("hides and restores footers without losing their wording", () => {
    const off = bulkUpdate([a], new Set(["a"]), { kind: "footer", enabled: false });
    expect(off[0]?.config.footer).toBe("Ask staff"); expect(off[0]?.config.layout?.["footer"]?.hidden).toBe(true);
    expect(bulkUpdate(off, new Set(["a"]), { kind: "footer", enabled: true })[0]?.config.layout?.["footer"]?.hidden).toBe(false);
  });
  it("uses each selected sign's own range for an ILS preset", () => {
    const result = bulkUpdate([a, b], new Set(["a", "b"]), { kind: "qr", preset: "koha", address: "catalog.example.org" });
    expect(result[0]?.config.qr).toBe("https://catalog.example.org/cgi-bin/koha/opac-search.pl?q=000%20%E2%80%93%20199");
    expect(result[1]?.config.qr).toBe("https://catalog.example.org/cgi-bin/koha/opac-search.pl?q=A%20%E2%80%93%20M");
  });
  it("supports one shared URL across all signs", () => { expect(bulkUpdate([a, b], new Set(["a", "b"]), { kind: "qr", preset: "shared", address: "https://catalog.example.org/search" }).map((s) => s.config.qr)).toEqual(["https://catalog.example.org/search", "https://catalog.example.org/search"]); });
  it("rejects unsafe catalog addresses", () => { expect(() => bulkUpdate([a], new Set(["a"]), { kind: "qr", preset: "shared", address: "javascript://bad.example.org" })).toThrow(); });
});

describe("growth room and range validation", () => {
  const items = Array.from({ length: 12 }, (_, i) => ({ call: String(i * 10), count: 10 }));
  it("reserves 25% headroom against a full-bay capacity", () => {
    expect(splitShelflist(items, 3, { targetFill: 75, bayCapacity: 40 }).map((s) => s.count)).toEqual([30, 30, 60]);
    expect(validateSpans(splitShelflist(items, 3, { targetFill: 75, bayCapacity: 40 }), 3, 30)).toEqual([{ bay: 3, message: "Over target fill: 60 items exceed 30. Add bays or increase capacity." }]);
  });
  it("preserves equal-item balancing without a measured bay capacity", () => { expect(splitShelflist(items, 3, { targetFill: 90 }).map((s) => s.count)).toEqual([40, 40, 40]); });
  it("flags overlapping ranges", () => { expect(validateSpans([{ start: "100", end: "200", count: 10 }, { start: "150", end: "300", count: 10 }]).some((w) => w.message.startsWith("Overlapping"))).toBe(true); });
  it("allows the shared boundaries used by the linked range editor", () => { expect(validateSpans([{ start: "100", end: "200", count: 10 }, { start: "200", end: "300", count: 10 }])).toEqual([]); });
  it("flags backwards call numbers", () => { expect(validateSpans([{ start: "300", end: "100", count: 10 }]).some((w) => w.message.startsWith("Out-of-order"))).toBe(true); });
  it("flags empty bays and missing requested bays", () => { expect(validateSpans([{ start: "", end: "", count: 0 }], 2).map((w) => w.bay)).toEqual([1, 2]); });
});

describe("sample data and production handoff", () => {
  it("loads a balanced six-bay shelflist sample", () => { expect(splitShelflist(parseShelflist(SAMPLE_SHELFLIST), 6).map((s) => s.count)).toEqual([30, 30, 30, 30, 30, 30]); });
  it("creates sample aisles with zones for batch filtering", () => { const { signs, skipped } = signsFromCsv(SAMPLE_AISLES, DEFAULT_CONFIG); expect(signs).toHaveLength(6); expect(skipped).toBe(0); expect(signs.filter((s) => s.config.zone === "First Floor")).toHaveLength(4); });
  it("includes substrate, finish, zone and one manifest row per sign", () => { const [header, ...rows] = parseCsv(manifestCsv([a, b])); expect(header).toContain("Substrate"); expect(header).toContain("Finish"); expect(header).toContain("Zone/Floor"); expect(rows).toHaveLength(2); expect(rows[0]?.at(-1)).toBe("First Floor"); });
  it("provides original wording and all preflight findings for fabrication", () => { const text = handoffSummary([a], ["Page 1: Contrast warning"]); expect(text).toContain("000 – 199"); expect(text).toContain("Grade 2 preview is a limited"); expect(text).toContain("Page 1: Contrast warning"); });
});