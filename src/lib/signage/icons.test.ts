import { describe, expect, it } from "vitest";
import { filterSignIcons, ICON_MAP, SIGN_ICONS } from "./icons";
import { COLLECTIONS } from "./presets";

describe("sign icon catalog", () => {
  it.each(["Texas", "ComicBooks", "Newspaper", "LocalAuthors"])("provides the requested %s symbol", (id) => {
    expect(ICON_MAP[id]).toBeDefined();
  });
  it("keeps all existing collection icons available", () => {
    for (const collection of COLLECTIONS) expect(ICON_MAP[collection.icon]).toBeDefined();
  });
  it("uses unique IDs with a renderable component for every entry", () => {
    expect(new Set(SIGN_ICONS.map((icon) => icon.id)).size).toBe(SIGN_ICONS.length);
    for (const icon of SIGN_ICONS) expect(icon.component).toBeDefined();
  });
  it("finds graphic novels through the comic books search keywords", () => {
    expect(filterSignIcons("graphic novels").map((icon) => icon.id)).toEqual(expect.arrayContaining(["ComicBooks", "GraphicNovels"]));
  });
  it("finds local authors with a case-insensitive multi-word search", () => {
    expect(filterSignIcons("  LOCAL authors ").map((icon) => icon.id)).toEqual(["LocalAuthors"]);
  });
  it("restricts search results to the selected category", () => {
    expect(filterSignIcons("Texas", "Books & reading")).toEqual([]);
    expect(filterSignIcons("Texas", "Places & history").map((icon) => icon.id)).toEqual(["Texas"]);
  });
});