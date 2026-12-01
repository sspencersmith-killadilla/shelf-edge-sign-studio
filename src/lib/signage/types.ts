export type TemplateId = "civic" | "editorial" | "wayfinding" | "playful" | "overlay" | "blank" | "book-adult" | "book-teens" | "book-kids" | "book-media" | "book-special" | "minimal" | "ada" | "bilingual" | "heritage" | "ribbon" | "strip";
export type Arrow = "none" | "left" | "right" | "up" | "down" | "both";
export type Align = "left" | "center" | "right";
export type Frame = "none" | "thin" | "thick" | "double";
export type ImageFit = "cover" | "contain" | "tile";
export type Focal = "center" | "top" | "bottom" | "left" | "right";
export type CollectionId = "adult-fiction" | "adult-nonfiction" | "young-adult" | "mid-grade" | "kids" | "genealogy" | "holds" | "lc-academic" | "lc-history"
  | "dvd" | "tv" | "audiobooks" | "games" | "mystery" | "scifi" | "romance" | "graphic" | "large-print"
  | "board" | "early-readers" | "j-nonfiction" | "parenting" | "things" | "spanish" | "periodicals" | "new" | "biography" | "cooking";

export interface Palette { primary: string; accent: string; text: string; background: string }

export interface SignConfig {
  collection: CollectionId;
  template: TemplateId;
  showHeader: boolean;
  header: string;
  title: string;
  /** Second-language title shown under the main title (e.g. Spanish). */
  titleAlt: string;
  range: string;
  subRanges: string;
  showAisle: boolean;
  aisle: string;
  showZone: boolean;
  zone: string;
  arrow: Arrow;
  footer: string;
  showIcon: boolean;
  icon: string;
  customIcon?: string | null;
  customIconName?: string | null;
  palette: Palette;
  headingFont: string;
  bodyFont: string;
  titleScale: number;
  rangeScale: number;
  bodyScale: number;
  align: Align;
  image: string | null;
  imageFit: ImageFit;
  focal: Focal;
  tint: string;
  tintOpacity: number;
  blur: number;
  sizePreset: string;
  width: number;
  height: number;
  padding: number;
  frame: Frame;
  dir?: "ltr" | "rtl";
  qr?: string;
  braille?: boolean;
  brailleGrade?: 1 | 2;
  /** Mounting hardware overlay id (see HARDWARE in production.ts). */
  hardware?: string;
  layout?: import("./layout").Layout;
  grid?: number;
  elements?: import("./layout").CustomElement[];
}

export interface SavedSign { id: string; name: string; savedAt: number; config: SignConfig }
