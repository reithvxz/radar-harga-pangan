import { describe, expect, it } from "vitest";
import grid from "@/lib/data/map.json";
import { forecast, ITEMS, judge, LAST, median, monthName, months, nation, newest, price, provinces, rangeOf, row, season, thin } from "@/lib/data";

const at = (n: string) => provinces.findIndex((p) => p.name === n);

describe("data", () => {
  it("has every item in every province, without holes in the calendar", () => {
    expect(provinces).toHaveLength(34);
    for (const i of ITEMS) for (let p = 0; p < 34; p++) expect(newest(i.id, p)).toBeGreaterThan(LAST - 6);
    months.forEach((m, k) => k && expect(Number(m.slice(5)) - 1).toBe(Number(months[k - 1].slice(5)) % 12));
  });
  it("agrees with prices looked up by hand in the WFP file", () => {
    const m = months.indexOf("2026-11");
    expect(price("cabai", at("Maluku"), m)).toBe(137500);
    expect(price("cabai", at("Bali"), m)).toBe(42500);
    expect(nation("beras")[m]).toBeGreaterThan(15000);
    expect(monthName(m)).toBe("November 2026");
  });
  it("puts every province on the map", () => expect(new Set((grid as number[][]).map((g) => g[2])).size).toBe(34));
});

describe("judging a price", () => {
  it("never calls a price normal that no market comes near", () => {
    for (const i of ITEMS) for (let p = 0; p < 34; p++) {
      const r = rangeOf(i.id, p);
      expect(judge(i.id, p, r.lo).verdict).toBe("wajar");
      expect(judge(i.id, p, r.hi).verdict).toBe("wajar");
      expect(judge(i.id, p, r.hi * 1.01).verdict).not.toBe("wajar");
      expect(judge(i.id, p, r.hi * 3).verdict).toBe("mahal");
      expect(judge(i.id, p, r.lo / 3).verdict).toBe("murah");
      const mid = price(i.id, p, r.m)!;
      expect(mid).toBeGreaterThanOrEqual(r.lo - 1);
      expect(mid).toBeLessThanOrEqual(r.hi + 1);
    }
  });
});

describe("season and forecast", () => {
  it("leaves out months with few markets", () => {
    const s = season("beras");
    thin.forEach((t, m) => t && expect(s[m]).toBeNull());
  });
  it("keeps the guess inside its range, and equal to the last price where no model is used", () => {
    for (const i of ITEMS) forecast[i.id].next.forEach((g, p) => {
      if (!g) return expect(price(i.id, p, LAST)).toBeNull();
      expect(g[0]).toBeLessThanOrEqual(g[1]);
      expect(g[2]).toBeGreaterThanOrEqual(g[1]);
      if (!forecast[i.id].model) expect(Math.abs(g[1] - price(i.id, p, LAST)!)).toBeLessThanOrEqual(1);
    });
  });
  it("finds the middle", () => {
    expect(median([3, null, 1, 2])).toBe(2);
    expect(median([4, 1])).toBe(2.5);
    expect(median(row("cabai", months.indexOf("2024-08")))).toBeNull();
  });
});
