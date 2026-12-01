import { parseCsv } from "./csv";

export interface Span { start: string; end: string; count: number }

/** Sort key: Dewey numbers sort numerically after any letter prefix (FIC, J, E…); LC classes sort by letters then number. */
export function callKey(cn: string) {
  const s = cn.trim().toUpperCase().replace(/\s+/g, " ");
  const m = s.match(/^([A-Z ]*?)\s*(\d+(?:\.\d+)?)?(.*)$/);
  return { prefix: (m?.[1] ?? "").trim(), num: m?.[2] ? parseFloat(m[2]) : -1, rest: (m?.[3] ?? "").trim(), raw: s };
}
export function compareCall(a: string, b: string) {
  const x = callKey(a), y = callKey(b);
  return x.prefix.localeCompare(y.prefix) || x.num - y.num || x.rest.localeCompare(y.rest, undefined, { numeric: true }) || x.raw.localeCompare(y.raw);
}

/** Reads a shelflist export. Needs a call-number column; an optional count/items column weights each row (default 1 item). */
export function parseShelflist(text: string): { call: string; count: number }[] {
  const [head, ...rows] = parseCsv(text);
  if (!head) throw new Error("The file is empty");
  const h = head.map((x) => x.trim().toLowerCase());
  const ci = h.findIndex((x) => /call ?(number|no|#)?|callnumber|call_number/.test(x));
  if (ci < 0) throw new Error('Add a "call number" column to the file');
  const ni = h.findIndex((x) => /^(count|items|item count|copies|qty|quantity)$/.test(x));
  return rows.map((r) => ({ call: (r[ci] ?? "").trim(), count: ni >= 0 ? Math.max(0, Number(r[ni]) || 0) : 1 })).filter((r) => r.call);
}

/** Splits sorted items into `panels` spans with as close to equal item counts as possible. */
export function splitShelflist(items: { call: string; count: number }[], panels: number, options: { targetFill?: number; bayCapacity?: number } = {}): Span[] {
  const list = [...items].sort((a, b) => compareCall(a.call, b.call));
  const n = Math.max(1, Math.min(Math.floor(panels), list.length));
  const total = list.reduce((s, x) => s + x.count, 0);
  const spans: Span[] = []; let i = 0, done = 0;
  for (let p = 0; p < n; p++) {
    if (i >= list.length) break;
    const fill = Math.min(100, Math.max(1, options.targetFill ?? 100)) / 100;
    const target = options.bayCapacity ? options.bayCapacity * fill * (p + 1) : (total * (p + 1)) / n;
    const first = list[i]; if (!first) break;
    const start = first.call; let c = 0;
    const left = n - p - 1;
    while (i < list.length) { const row = list[i]; if (!row || (i > 0 && c > 0 && !(done + c + row.count / 2 <= target && list.length - i > left))) break; c += row.count; i++; }
    if (p === n - 1) while (i < list.length) { c += list[i]?.count ?? 0; i++; }
    spans.push({ start, end: list[i - 1]?.call ?? start, count: c }); done += c;
  }
  return spans;
}

/** Changing a panel's end moves the next panel's start to match, so no shelf segment is skipped. */
export function cascadeEnd(spans: Span[], i: number, end: string): Span[] {
  return spans.map((s, j) => (j === i ? { ...s, end } : j === i + 1 ? { ...s, start: end } : s));
}
export const spanLabel = (s: Span) => (s.start === s.end ? s.start : `${s.start} – ${s.end}`);

export function validateSpans(spans: Span[], requestedBays = spans.length, targetItems?: number) {
  const warnings: { bay: number; message: string }[] = [];
  spans.forEach((s, i) => {
    if (!s.start.trim() || !s.end.trim() || s.count <= 0) warnings.push({ bay: i + 1, message: "Empty bay: add call numbers and items." });
    if (compareCall(s.start, s.end) > 0) warnings.push({ bay: i + 1, message: "Out-of-order range: start is after end." });
    const previous = spans[i - 1];
    // Matching boundaries are intentional in the linked range editor.
    if (previous && compareCall(s.start, previous.end) < 0) warnings.push({ bay: i + 1, message: "Overlapping range: starts before the previous bay ends." });
    if (previous && compareCall(s.start, previous.start) < 0) warnings.push({ bay: i + 1, message: "Out-of-order bays: starts before the previous bay." });
    if (targetItems && s.count > targetItems) warnings.push({ bay: i + 1, message: `Over target fill: ${s.count} items exceed ${Math.floor(targetItems)}. Add bays or increase capacity.` });
  });
  if (requestedBays > spans.length) warnings.push({ bay: spans.length + 1, message: `${requestedBays - spans.length} empty bay(s): fewer shelflist rows than requested bays.` });
  return warnings;
}
