import { CSS_PX_PER_IN } from "./size";

/** Rule of thumb used in wayfinding: 1 inch of letter height per 10 ft of viewing distance. Cap height ≈ 0.7 of font size. */
export function readableDistanceFt(fontSizePx: number) {
  const capIn = (fontSizePx * 0.7) / CSS_PX_PER_IN;
  return Math.round(capIn * 10);
}

const L = "⠁⠃⠉⠙⠑⠋⠛⠓⠊⠚⠅⠇⠍⠝⠕⠏⠟⠗⠎⠞⠥⠧⠺⠭⠽⠵";
const D = "⠚⠁⠃⠉⠙⠑⠋⠛⠓⠊"; // 0-9 (a–j)
/** Uncontracted (Grade 1) braille preview using Unicode cells. Reference only; a sign fabricator produces tactile braille. */
export function toBraille(text: string) {
  let out = "", num = false;
  for (const ch of text) {
    const c = ch.toLowerCase();
    if (/[0-9]/.test(c)) { if (!num) { out += "⠼"; num = true; } out += D[+c]; continue; }
    num = false;
    if (c >= "a" && c <= "z") out += (ch !== c ? "⠠" : "") + L[c.charCodeAt(0) - 97];
    else if (c === " ") out += "⠀";
    else if (c === "." ) out += "⠲";
    else if (c === "-" || c === "–") out += "⠤";
    else if (c === ",") out += "⠂";
  }
  return out;
}

/** Very bright, saturated screen colors (RGB) often print noticeably duller in CMYK. */
export function cmykRisk(hex: string) {
  const h = hex.replace("#", "").padEnd(6, "0");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const sat = max === 0 ? 0 : (max - min) / max;
  return sat > 0.8 && max > 0.85;
}

const WORDSIGNS: Record<string, string> = { but: "⠃", can: "⠉", do: "⠙", every: "⠑", from: "⠋", go: "⠛", have: "⠓", just: "⠚", knowledge: "⠅", like: "⠇", more: "⠍", not: "⠝", people: "⠏", quite: "⠟", rather: "⠗", so: "⠎", that: "⠞", us: "⠥", very: "⠧", will: "⠺", it: "⠭", you: "⠽", as: "⠵", and: "⠯", for: "⠿", of: "⠷", the: "⠮", with: "⠾" };
const GROUPS: [string, string][] = [["and", "⠯"], ["for", "⠿"], ["of", "⠷"], ["the", "⠮"], ["with", "⠾"], ["ing", "⠬"], ["ch", "⠡"], ["sh", "⠩"], ["th", "⠹"], ["wh", "⠱"], ["ou", "⠳"], ["st", "⠌"], ["gh", "⠣"], ["ed", "⠫"], ["er", "⠻"], ["ow", "⠪"], ["ar", "⠜"]];

/** Contracted (UEB Grade 2) preview: whole-word signs, strong contractions and common groupsigns. Reference only. */
export function toBraille2(text: string) {
  return text.split(/(\s+)/).map((tok) => {
    if (!tok.trim()) return "⠀";
    const m = tok.match(/^([A-Za-z]+)(.*)$/);
    if (!m) return toBraille(tok);
    const [, word, tail] = m as unknown as [string, string, string];
    const lower = word.toLowerCase();
    const caps = word.length > 1 && word === word.toUpperCase() ? "⠠⠠" : word[0] !== word[0]!.toLowerCase() ? "⠠" : "";
    let body = WORDSIGNS[lower];
    if (!body) {
      body = "";
      for (let i = 0; i < lower.length;) {
        const g = GROUPS.find(([k]) => lower.startsWith(k, i));
        if (g) { body += g[1]; i += g[0].length; } else { body += toBraille(lower[i]!); i++; }
      }
    }
    return caps + body + toBraille(tail);
  }).join("");
}
