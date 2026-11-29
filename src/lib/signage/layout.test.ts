import { describe, expect, it } from "vitest";
import { snap, moveElement, setElementHidden } from "./layout";
import { paletteFromPixels } from "./photoPalette";
import { contrastRatio } from "./contrast";

describe("snap grid", () => {
  it("snaps to quarter-inch grid", () => { expect(snap(1.13, 0.25)).toBe(1.25); expect(snap(-0.6, 0.5)).toBe(-0.5); });
  it("grid 0 leaves position free", () => { expect(snap(1.137, 0)).toBe(1.137); });
  it("moveElement stores snapped offsets per element", () => {
    expect(moveElement({ title: { x: 0, y: 0, s: 1.5 } }, "title", 0.9, 2.1, 0.5)).toEqual({ title: { x: 1, y: 2, s: 1.5 } });
  });
  it("supports the new 1/16-inch grid without rounding away 1/16", () => { expect(snap(0.1, 0.0625)).toBe(0.125); expect(snap(0.0625, 0.0625)).toBe(0.0625); });
  it("moving preserves rotation and removal state", () => {
    expect(moveElement({ title: { x: 0, y: 0, r: 37, hidden: true } }, "title", 0.2, 0.2, 0.125)).toEqual({ title: { x: 0.25, y: 0.25, r: 37, hidden: true } });
  });
  it("removal is reversible without losing position or rotation", () => {
    const hidden = setElementHidden({ title: { x: 1, y: 2, r: 45 } }, "title");
    expect(hidden["title"]).toEqual({ x: 1, y: 2, r: 45, hidden: true });
    expect(setElementHidden(hidden, "title", false)["title"]).toEqual({ x: 1, y: 2, r: 45, hidden: false });
  });
});

describe("photo palette", () => {
  it("derives readable colors from a blue/orange photo", () => {
    const px: number[] = [];
    for (let i = 0; i < 300; i++) px.push(20, 60, 160, 255);
    for (let i = 0; i < 100; i++) px.push(240, 130, 20, 255);
    for (let i = 0; i < 200; i++) px.push(230, 235, 240, 255);
    const p = paletteFromPixels(px);
    expect(contrastRatio(p.text, p.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(p.background, p.primary)).toBeGreaterThanOrEqual(4.5);
    const [r, , b] = [1, 3, 5].map((i) => parseInt(p.primary.slice(i, i + 2), 16));
    expect(b!).toBeGreaterThan(r!);
  });
});

import { newCustomElement, partsForTemplate as parts2 } from "./layout";
describe("custom elements", () => {
  it("centers a new element on the sign", () => {
    const e = newCustomElement("box", "a", 12, 18, "#000");
    expect(e.x0 + e.w / 2).toBeCloseTo(6); expect(e.y0 + e.h / 2).toBeCloseTo(9);
  });
  it("blank template has no built-in decorations", () => { expect(parts2("blank")).toEqual(["frame", "qr", "braille"]); });
});
