import { describe, expect, it } from "vitest";
import { applyCollection, applyTemplate, bookRangeColumns, DEFAULT_CONFIG, TEMPLATES } from "./presets";
import { sizePresetPatch } from "./size";

describe("independent content, style and size", () => {
  it("shelf strip is an 11 by 3 landscape size even from a portrait sign", () => {
    expect(sizePresetPatch("shelf-edge-strip", "portrait")).toEqual({ sizePreset: "shelf-edge-strip", width: 11, height: 3 });
  });
  it("every style keeps Letter dimensions and custom wording", () => {
    const cfg = { ...DEFAULT_CONFIG, title: "LOCAL AUTHORS\nFICTION", range: "FIC A – G", aisle: "AISLE 24", zone: "Floor 2", arrow: "left" as const };
    for (const t of TEMPLATES) {
      const next = applyTemplate(cfg, t.id);
      expect([next.width, next.height, next.sizePreset]).toEqual([8.5, 11, "letter"]);
      expect([next.title, next.range, next.subRanges, next.aisle, next.zone, next.arrow, next.icon]).toEqual([cfg.title, cfg.range, cfg.subRanges, "AISLE 24", "Floor 2", "left", cfg.icon]);
    }
  });
  it("collection changes preserve an Open Book style, palette, fonts and shelf-strip size", () => {
    const cfg = { ...applyTemplate(DEFAULT_CONFIG, "book-teens"), ...sizePresetPatch("shelf-edge-strip", "portrait") };
    const next = applyCollection(cfg, "mystery");
    expect(next.title).toBe("MYSTERY");
    expect(next.range).toBe("MYS A – Z");
    expect(next.icon).toBe("Search");
    expect(next.template).toBe("book-teens");
    expect(next.palette).toEqual(cfg.palette);
    expect([next.headingFont, next.bodyFont]).toEqual([cfg.headingFont, cfg.bodyFont]);
    expect([next.width, next.height, next.sizePreset]).toEqual([11, 3, "shelf-edge-strip"]);
  });
  it("Open Book keeps one range intact without a divider", () => {
    expect(bookRangeColumns("FIC A – G\nLocal authors")).toEqual(["FIC A – G\nLocal authors"]);
  });
  it("Open Book splits only at an explicit pipe", () => {
    expect(bookRangeColumns("FIC A – C | FIC D – G")).toEqual(["FIC A – C", "FIC D – G"]);
    expect(bookRangeColumns("")).toEqual([]);
  });
});