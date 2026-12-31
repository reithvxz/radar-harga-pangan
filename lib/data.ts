import raw from "./data/prices.json";

type Forecast = { model: boolean; win: number; next: (number[] | null)[]; lo: number; hi: number; pick: number[]; test: number[]; months: number; inside: number; usual: number };
type Raw = {
  months: string[]; markets: number[]; provinces: { key: string; name: string }[];
  items: Record<string, (number | null)[][]>; range: Record<string, [string, number, number, number][]>; forecast: Record<string, Forecast>;
};
const data = raw as unknown as Raw;
export const { months, markets, provinces, forecast } = data;
export const LAST = months.length - 1;

/** `grams` is the weight one object stands for on the page "Dapat segini". These are round assumptions, not data. */
export const ITEMS = [
  { id: "cabai", name: "Cabai keriting", one: "cabai", grams: 5 },
  { id: "bawang-merah", name: "Bawang merah", one: "siung", grams: 10 },
  { id: "bawang-putih", name: "Bawang putih", one: "bonggol", grams: 40 },
  { id: "beras", name: "Beras", one: "butir", grams: 25 },
  { id: "telur", name: "Telur", one: "telur", grams: 60 },
  { id: "ayam", name: "Daging ayam", one: "potong", grams: 100 },
  { id: "sapi", name: "Daging sapi", one: "potong", grams: 25 },
  { id: "minyak", name: "Minyak goreng", one: "tetes besar", grams: 25 },
  { id: "gula", name: "Gula", one: "kotak", grams: 25 },
] as const;
export type ItemId = (typeof ITEMS)[number]["id"];
export const itemOf = (id: string) => ITEMS.find((i) => i.id === id)!;
export const isItem = (id: string | null): id is ItemId => ITEMS.some((i) => i.id === id);

/** Months in which too few markets reported to compare with other months. */
export const thin = markets.map((n) => n < 150);
export const price = (id: string, p: number, m: number) => data.items[id][p][m];
export const row = (id: string, m: number) => provinces.map((_, p) => price(id, p, m));
export const rangeOf = (id: string, p: number) => {
  const [month, lo, hi, n] = data.range[id][p];
  return { m: months.indexOf(month), lo, hi, n };
};

export function median(list: (number | null)[]): number | null {
  const s = list.filter((v): v is number => v !== null).sort((a, b) => a - b);
  if (!s.length) return null;
  const h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
}
const cache = new Map<string, (number | null)[]>();
/** The middle of the provinces, month by month. */
export function nation(id: string) {
  let v = cache.get(id);
  if (!v) cache.set(id, (v = months.map((_, m) => median(row(id, m)))));
  return v;
}
/** The newest month at or before `m` in which this province has a price. */
export function newest(id: string, p: number, m = LAST) {
  while (m >= 0 && price(id, p, m) === null) m--;
  return m;
}

/** Fixed per item, so that heights can be compared between months. */
const scales = new Map<string, { lo: number; hi: number; dev: number }>();
export function scaleOf(id: string) {
  let s = scales.get(id);
  if (!s) {
    const all: number[] = [];
    const dev: number[] = [];
    months.forEach((_, m) => {
      const mid = nation(id)[m];
      for (const v of row(id, m)) if (v !== null) {
        all.push(v);
        if (v > mid!) dev.push(v / mid! - 1);
      }
    });
    const q = (l: number[], f: number) => l.sort((a, b) => a - b)[Math.floor((l.length - 1) * f)];
    s = { lo: q(all, 0.02), hi: q(all, 0.98), dev: q(dev, 0.85) };
    scales.set(id, s);
  }
  return s;
}

const MONTH = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
export const MON = MONTH.map((m) => m.slice(0, 3));
export const monthName = (m: number) => {
  const [y, k] = months[0].split("-").map(Number);
  const n = k - 1 + m;
  return `${MONTH[n % 12]} ${y + Math.floor(n / 12)}`;
};
const nf = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });
export const rp = (v: number, to = 1) => `Rp${nf.format(Math.round(v / to) * to)}`;
export const near = (v: number) => rp(v, v >= 100000 ? 500 : 100);
export const pc = (v: number) => `${nf.format(Math.abs(v) * 100)}%`;
export const dec = (v: number, d = 1) => new Intl.NumberFormat("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
export const weight = (g: number) => (g >= 1000 ? `${dec(g / 1000, g >= 10000 ? 0 : 1)} kg` : `${nf.format(Math.round(g))} gram`);
export const provinceAt = (name: string | null, or: string) => {
  const i = provinces.findIndex((p) => p.name === name);
  return i >= 0 ? i : provinces.findIndex((p) => p.name === or);
};

/** Is an offered price normal? Between the cheapest and the dearest market it is. Just outside, by no more than prices usually move in a month, it is a little off. */
export function judge(id: string, p: number, offer: number) {
  const r = rangeOf(id, p);
  const u = forecast[id].usual;
  const lo = r.lo / (1 + u);
  const hi = r.hi * (1 + u);
  const verdict = offer < lo ? "murah" : offer < r.lo ? "agak murah" : offer <= r.hi ? "wajar" : offer <= hi ? "agak mahal" : "mahal";
  return { ...r, lo, hi, low: r.lo, high: r.hi, verdict } as const;
}

const EID = ["2020-05", "2021-05", "2022-05", "2023-04", "2024-04", "2025-03", "2026-03", "2027-03"];
export const eid = new Set(EID.map((m) => months.indexOf(m)).filter((m) => m >= 0));
/** How far each month was above or below the thirteen months around it. */
export function season(id: string) {
  const n = nation(id).map((v, m) => (thin[m] ? null : v));
  return n.map((v, m) => {
    if (v === null) return null;
    const near = n.slice(Math.max(0, m - 6), m + 7).filter((q): q is number => q !== null);
    return near.length < 7 ? null : v / (near.reduce((a, b) => a + b, 0) / near.length) - 1;
  });
}
