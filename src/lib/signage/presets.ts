import type { CollectionId, Palette, SignConfig, TemplateId } from "./types";

export { ICONS } from "./icons";

export const TEMPLATE_GROUPS = ["Civic & Architectural", "Wayfinding & Accessibility", "Editorial & Heritage", "Open Book Series", "Image & Blank"] as const;
export type TemplateGroup = (typeof TEMPLATE_GROUPS)[number];
export const TEMPLATES: { id: TemplateId; name: string; blurb: string; group: TemplateGroup }[] = [
  { id: "civic", name: "Modern Civic Bold", blurb: "Header band, huge call numbers" , group: "Civic & Architectural" },
  { id: "editorial", name: "Editorial Classic", blurb: "Double frame, serif heading" , group: "Editorial & Heritage" },
  { id: "wayfinding", name: "Wayfinding Split", blurb: "Side bar with aisle & arrow" , group: "Wayfinding & Accessibility" },
  { id: "playful", name: "Playful Geometric", blurb: "Rounded shapes, badge" , group: "Civic & Architectural" },
  { id: "overlay", name: "Full-Bleed Image", blurb: "Photo with glass card" , group: "Image & Blank" },
  { id: "book-adult", name: "Open Book: Adult", blurb: "Navy & aqua, split ranges" , group: "Open Book Series" },
  { id: "book-teens", name: "Open Book: Teens", blurb: "Red & pink, split ranges" , group: "Open Book Series" },
  { id: "book-kids", name: "Open Book: Kids", blurb: "Orange & gold, split ranges" , group: "Open Book Series" },
  { id: "book-media", name: "Open Book: Media", blurb: "Green & lime, open center" , group: "Open Book Series" },
  { id: "book-special", name: "Open Book: Special", blurb: "Purple & lilac, open center" , group: "Open Book Series" },
  { id: "minimal", name: "Architectural Minimalist", blurb: "Swiss grid, hairline rules", group: "Civic & Architectural" },
  { id: "ada", name: "High-Contrast ADA", blurb: "Max contrast, big aisle badge", group: "Wayfinding & Accessibility" },
  { id: "ribbon", name: "Aisle Ribbon Navigator", blurb: "Full-height color-coded edge", group: "Wayfinding & Accessibility" },
  { id: "strip", name: "Horizontal Shelf Runner", blurb: "Horizontal band, any paper size", group: "Wayfinding & Accessibility" },
  { id: "bilingual", name: "Bilingual Symmetrical", blurb: "Equal dual-language cards", group: "Editorial & Heritage" },
  { id: "heritage", name: "Heritage Carnegie", blurb: "Corner filigree, small caps", group: "Editorial & Heritage" },
  { id: "blank", name: "Blank Page", blurb: "Start empty, add your own elements" , group: "Image & Blank" },
];

export const COLLECTION_GROUPS = ["Adult & Fiction", "Youth & School", "Media & AV", "Dewey, LC & BISAC", "Community & Services"] as const;
export type CollectionGroup = (typeof COLLECTION_GROUPS)[number];
interface Collection { id: CollectionId; group: CollectionGroup; name: string; title: string; range: string; sub: string; icon: string; palette: Palette; template: TemplateId; headingFont: string; bodyFont: string }

export const COLLECTIONS: Collection[] = [
  { id: "adult-fiction", group: "Adult & Fiction", name: "Adult Fiction", title: "ADULT FICTION", range: "FIC A – FIC G", sub: "Authors A through G\nMystery • Literary • Romance", icon: "BookOpen", palette: { primary: "#1B2A4A", accent: "#C9A14A", text: "#1B2A4A", background: "#FBF8F1" }, template: "civic", headingFont: "Montserrat", bodyFont: "Inter" },
  { id: "adult-nonfiction", group: "Dewey, LC & BISAC", name: "Adult Nonfiction", title: "ADULT NONFICTION", range: "000 – 399", sub: "000 Computers & Information\n100 Philosophy & Psychology\n200 Religion\n300 Social Sciences", icon: "Library", palette: { primary: "#3F5873", accent: "#C8643B", text: "#22303F", background: "#F5F3EF" }, template: "wayfinding", headingFont: "Space Grotesk", bodyFont: "DM Sans" },
  { id: "young-adult", group: "Youth & School", name: "Young Adult", title: "YOUNG ADULT", range: "YA FIC A – M", sub: "Fantasy • Sci-Fi • Contemporary", icon: "Sparkles", palette: { primary: "#0F8B8D", accent: "#F2705E", text: "#10333A", background: "#F2FBFA" }, template: "civic", headingFont: "Oswald", bodyFont: "DM Sans" },
  { id: "mid-grade", group: "Youth & School", name: "Mid Grade", title: "MID GRADE", range: "J FIC A – Z", sub: "Chapter books for ages 8–12", icon: "Compass", palette: { primary: "#1F4FD1", accent: "#F5A623", text: "#132A6B", background: "#F4F7FF" }, template: "playful", headingFont: "Fredoka", bodyFont: "DM Sans" },
  { id: "kids", group: "Youth & School", name: "Kids Books", title: "PICTURE BOOKS", range: "E A – M", sub: "Easy readers & picture books", icon: "Star", palette: { primary: "#14915B", accent: "#FFD23F", text: "#0D3B27", background: "#F3FBF5" }, template: "playful", headingFont: "Fredoka", bodyFont: "Fredoka" },
  { id: "genealogy", group: "Community & Services", name: "Genealogy", title: "GENEALOGY", range: "GEN 929.1 – 976.4", sub: "Family histories\nCounty records • Cemetery indexes", icon: "TreePine", palette: { primary: "#6E1F2E", accent: "#B8955A", text: "#3D1219", background: "#F6EEDC" }, template: "editorial", headingFont: "Playfair Display", bodyFont: "Lora" },
  { id: "holds", group: "Community & Services", name: "Holds", title: "HOLDS", range: "HOLDS A – Z", sub: "Shelved by patron last name", icon: "Clock", palette: { primary: "#2B2F33", accent: "#0A5EB0", text: "#1C1F22", background: "#FFFFFF" }, template: "civic", headingFont: "Inter", bodyFont: "Inter" },
  { id: "lc-academic", group: "Dewey, LC & BISAC", name: "LC: Science (Q)", title: "SCIENCE", range: "Q – QR", sub: "QA Mathematics\nQC Physics\nQD Chemistry\nQH Natural History", icon: "Search", palette: { primary: "#23395B", accent: "#4BA3C3", text: "#1A2A44", background: "#F6F9FC" }, template: "wayfinding", headingFont: "Space Grotesk", bodyFont: "Inter" },
  { id: "lc-history", group: "Dewey, LC & BISAC", name: "LC: History (D–F)", title: "HISTORY", range: "D – F", sub: "D World History\nE–F History of the Americas", icon: "Landmark", palette: { primary: "#4A3B2A", accent: "#C08A3E", text: "#2E241A", background: "#FAF6EF" }, template: "editorial", headingFont: "Merriweather", bodyFont: "Lora" },
  { id: "mystery", group: "Adult & Fiction", name: "Mystery & Crime", title: "MYSTERY", range: "MYS A – Z", sub: "Cozy • Police Procedural • Thrillers", icon: "Search", palette: { primary: "#1E1E24", accent: "#B23A48", text: "#1E1E24", background: "#F4F1EC" }, template: "ribbon", headingFont: "Oswald", bodyFont: "Inter" },
  { id: "scifi", group: "Adult & Fiction", name: "Sci-Fi & Fantasy", title: "SCI-FI & FANTASY", range: "SF/F A – Z", sub: "Space Opera • Dystopian • Epic Fantasy", icon: "Rocket", palette: { primary: "#24175C", accent: "#38C6D9", text: "#1A1240", background: "#F3F2FB" }, template: "minimal", headingFont: "Space Grotesk", bodyFont: "Inter" },
  { id: "romance", group: "Adult & Fiction", name: "Romance", title: "ROMANCE", range: "ROM A – Z", sub: "Contemporary • Historical • Paranormal", icon: "Heart", palette: { primary: "#8E2350", accent: "#E8A0B4", text: "#4F1430", background: "#FDF4F6" }, template: "heritage", headingFont: "Playfair Display", bodyFont: "Lora" },
  { id: "graphic", group: "Adult & Fiction", name: "Graphic Novels & Manga", title: "GRAPHIC NOVELS", range: "GN A – Z • MANGA", sub: "Comics • Graphic Memoirs\nShonen & Shojo", icon: "GraphicNovels", palette: { primary: "#111111", accent: "#FFD400", text: "#111111", background: "#FFFFFF" }, template: "playful", headingFont: "Oswald", bodyFont: "DM Sans" },
  { id: "large-print", group: "Adult & Fiction", name: "Large Print", title: "LARGE PRINT", range: "LP FIC A – Z", sub: "Comfortable 16pt+ reading format", icon: "LargePrint", palette: { primary: "#0B2545", accent: "#F2C14E", text: "#0B2545", background: "#FFFFFF" }, template: "ada", headingFont: "Inter", bodyFont: "Inter" },
  { id: "board", group: "Youth & School", name: "Board Books (0–2)", title: "BOARD BOOKS", range: "BB A – Z", sub: "Sturdy pages for babies and toddlers", icon: "BoardBooks", palette: { primary: "#E4572E", accent: "#FFC914", text: "#5A1E0E", background: "#FFF8EC" }, template: "playful", headingFont: "Fredoka", bodyFont: "Fredoka" },
  { id: "early-readers", group: "Youth & School", name: "Early Readers", title: "EARLY READERS", range: "READER LEVEL 1 – 4", sub: "Phonics • Sight words • Step-by-Step", icon: "BookText", palette: { primary: "#2E86AB", accent: "#F6AE2D", text: "#123A4B", background: "#F4FAFD" }, template: "playful", headingFont: "Fredoka", bodyFont: "DM Sans" },
  { id: "j-nonfiction", group: "Youth & School", name: "Kids Nonfiction", title: "KIDS NONFICTION", range: "J 000 – 999", sub: "Animals • Dinosaurs • Space • History", icon: "GraduationCap", palette: { primary: "#3A7D44", accent: "#F4D35E", text: "#183A1F", background: "#F6FBF2" }, template: "wayfinding", headingFont: "Fredoka", bodyFont: "DM Sans" },
  { id: "parenting", group: "Youth & School", name: "Parenting & Teacher", title: "PARENTING & EDU", range: "649.1 – 649.8", sub: "Child Development • Homeschooling • Literacy", icon: "Users", palette: { primary: "#5B4B8A", accent: "#F0A868", text: "#2E2647", background: "#FAF8FD" }, template: "minimal", headingFont: "DM Sans", bodyFont: "DM Sans" },
  { id: "dvd", group: "Media & AV", name: "DVDs & Feature Films", title: "FEATURE FILMS", range: "DVD FIC A – Z", sub: "Action • Comedy • Drama • New Releases", icon: "Film", palette: { primary: "#14141F", accent: "#E63946", text: "#14141F", background: "#F5F5F7" }, template: "civic", headingFont: "Oswald", bodyFont: "Inter" },
  { id: "tv", group: "Media & AV", name: "TV Series & Docs", title: "TELEVISION & DOCS", range: "DVD TV A – Z", sub: "Complete Series & Mini-Series", icon: "Monitor", palette: { primary: "#1D3557", accent: "#E9C46A", text: "#1D3557", background: "#F1F5F9" }, template: "ribbon", headingFont: "Montserrat", bodyFont: "Inter" },
  { id: "audiobooks", group: "Media & AV", name: "Audiobooks & Playaways", title: "AUDIOBOOKS", range: "CD AUDIO A – Z", sub: "Fiction & Nonfiction Unabridged", icon: "Audiobooks", palette: { primary: "#264653", accent: "#2A9D8F", text: "#1B323B", background: "#F2F8F7" }, template: "wayfinding", headingFont: "Montserrat", bodyFont: "DM Sans" },
  { id: "games", group: "Media & AV", name: "Video Games", title: "VIDEO GAMES", range: "GAMES A – Z", sub: "Nintendo Switch • PlayStation 5 • Xbox", icon: "Gamepad2", palette: { primary: "#3A0CA3", accent: "#4CC9F0", text: "#20065E", background: "#F4F2FE" }, template: "overlay", headingFont: "Space Grotesk", bodyFont: "DM Sans" },
  { id: "biography", group: "Dewey, LC & BISAC", name: "Biography & Memoir", title: "BIOGRAPHY", range: "BIO A – Z", sub: "Memoirs • Historical Figures • Leaders", icon: "Feather", palette: { primary: "#3D405B", accent: "#E07A5F", text: "#2A2C40", background: "#F8F6F1" }, template: "editorial", headingFont: "Merriweather", bodyFont: "Lora" },
  { id: "cooking", group: "Dewey, LC & BISAC", name: "Cooking & Food", title: "COOKING & FOOD", range: "641.5 COOK / FOOD", sub: "Baking • Global Cuisines • Quick Meals", icon: "Utensils", palette: { primary: "#7F2E12", accent: "#E9A03B", text: "#4A1A0A", background: "#FFF8F0" }, template: "minimal", headingFont: "Montserrat", bodyFont: "DM Sans" },
  { id: "things", group: "Community & Services", name: "Library of Things", title: "LIBRARY OF THINGS", range: "KIT 001 – 150", sub: "Tools • Musical Instruments\nSTEM Kits • Baking Pans", icon: "LibraryOfThings", palette: { primary: "#005F73", accent: "#EE9B00", text: "#00303A", background: "#F2F9FA" }, template: "civic", headingFont: "Space Grotesk", bodyFont: "Inter" },
  { id: "spanish", group: "Community & Services", name: "En Español", title: "EN ESPAÑOL", range: "SPAN FIC A – Z", sub: "Novelas • No Ficción • Literatura Infantil", icon: "WorldLanguages", palette: { primary: "#9B2226", accent: "#E9D8A6", text: "#5A1215", background: "#FFFBF2" }, template: "bilingual", headingFont: "Montserrat", bodyFont: "DM Sans" },
  { id: "periodicals", group: "Community & Services", name: "Periodicals & Newspapers", title: "PERIODICALS", range: "CURRENT ISSUES", sub: "Magazines • Local & National Dailies", icon: "Newspaper", palette: { primary: "#222222", accent: "#9A8C73", text: "#222222", background: "#F7F5F0" }, template: "editorial", headingFont: "Playfair Display", bodyFont: "Lora" },
  { id: "new", group: "Community & Services", name: "New & Noteworthy", title: "NEW & NOTEWORTHY", range: "HOT PICKS 14-DAY", sub: "Bestsellers • Staff Recommendations", icon: "NewReleases", palette: { primary: "#D62828", accent: "#FCBF49", text: "#4A0D0D", background: "#FFFAF0" }, template: "civic", headingFont: "Oswald", bodyFont: "Inter" },
];

export function getCollection(id: CollectionId) {
  const c = COLLECTIONS.find((c) => c.id === id) ?? COLLECTIONS[0];
  if (!c) throw new Error("No collection presets available");
  return c;
}

export function applyCollection(cfg: SignConfig, id: CollectionId): SignConfig {
  const c = getCollection(id);
  return { ...cfg, collection: id, title: c.title, range: c.range, subRanges: c.sub, icon: c.icon };
}

export const DEFAULT_CONFIG: SignConfig = applyCollection({
  collection: "adult-fiction", template: "civic", showHeader: true, header: "ROY & HELEN HALL MEMORIAL LIBRARY",
  title: "", titleAlt: "", range: "", subRanges: "", showAisle: true, aisle: "AISLE 04", showZone: true, zone: "2ND FLOOR • WEST WING",
  arrow: "right", footer: "Need help? Ask at the Reference Desk", showIcon: true, icon: "BookOpen",
  palette: { ...getCollection("adult-fiction").palette }, headingFont: "Montserrat", bodyFont: "Inter",
  titleScale: 1, rangeScale: 1, bodyScale: 1, align: "center", image: null, imageFit: "cover", focal: "center",
  tint: getCollection("adult-fiction").palette.primary, tintOpacity: 0.45, blur: 0, sizePreset: "letter", width: 8.5, height: 11, padding: 0.75, frame: "none", grid: 0.125,
}, "adult-fiction");

/** Style-only themes cannot overwrite wording or paper dimensions. */
type TemplateTheme = Pick<SignConfig, "palette" | "headingFont" | "bodyFont">;
export const BOOK_THEMES: Partial<Record<TemplateId, TemplateTheme>> = {
  "book-adult": { palette: { primary: "#1E3560", accent: "#56C5D4", text: "#066E91", background: "#F6F7F9" }, headingFont: "Montserrat", bodyFont: "Montserrat" },
  "book-teens": { palette: { primary: "#A32022", accent: "#F8B0B1", text: "#7E1719", background: "#F6F7F9" }, headingFont: "Montserrat", bodyFont: "Montserrat" },
  "book-kids": { palette: { primary: "#D07628", accent: "#EFBE63", text: "#904B23", background: "#F6F7F9" }, headingFont: "Montserrat", bodyFont: "Montserrat" },
  "book-media": { palette: { primary: "#82B541", accent: "#CEDF64", text: "#52873A", background: "#F6F7F9" }, headingFont: "Montserrat", bodyFont: "Montserrat" },
  "book-special": { palette: { primary: "#4A1850", accent: "#CB9AC6", text: "#3E0A3A", background: "#F6F7F9" }, headingFont: "Montserrat", bodyFont: "Montserrat" },
};
export function applyTemplate(cfg: SignConfig, template: TemplateId): SignConfig {
  const theme = BOOK_THEMES[template];
  return { ...cfg, template, ...(theme ? { ...theme, palette: { ...theme.palette }, tint: theme.palette.primary } : {}) };
}
export function bookRangeColumns(range: string): string[] {
  return range ? range.split("|").map((part) => part.trim()) : [];
}
export const isBookTemplate = (t: string) => t.startsWith("book-");
