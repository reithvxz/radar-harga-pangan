"use client";

import { useEffect, useState } from "react";
import { dec, isItem, itemOf, ITEMS, monthName, near, newest, pc, price, provinceAt, provinces, rp, type ItemId } from "@/lib/data";
import { readHash, writeHash } from "@/lib/hash";
import { Columns, Province } from "./ui";

type List = Partial<Record<ItemId, number>>;
const START: List = { beras: 5, telur: 1, ayam: 1, minyak: 1, cabai: 0.25, "bawang-merah": 0.5 };
const kg = (n: number) => (n < 1 ? `${n * 1000} g` : `${dec(n, n % 1 ? (n * 4) % 2 ? 2 : 1 : 0)} kg`);
const next = (n: number, up: boolean) => {
  const s = up ? (n < 1 ? 0.25 : n < 5 ? 0.5 : 1) : n <= 1 ? 0.25 : n <= 5 ? 0.5 : 1;
  return Math.max(0, Math.min(50, n + (up ? s : -s)));
};
const total = (l: List, p: number, back = 0) => {
  let sum = 0;
  for (const [id, n] of Object.entries(l)) {
    const v = price(id, p, newest(id, p) - back);
    if (v == null) return null;
    sum += v * n!;
  }
  return sum;
};

export function Belanja() {
  const [list, setList] = useState<List>(START);
  const [p, setP] = useState(provinceAt("Jawa Timur", ""));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const h = readHash();
    setP(provinceAt(h.get("daerah"), "Jawa Timur"));
    if (h.get("isi") !== null) {
      const l: List = {};
      for (const part of h.get("isi")!.split(",")) {
        const [id, n] = part.split(":");
        if (isItem(id) && Number(n) > 0 && Number(n) <= 50) l[id] = Math.round(Number(n) * 4) / 4;
      }
      setList(l);
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) writeHash({ daerah: provinces[p].name, isi: Object.entries(list).map(([k, n]) => `${k}:${n}`).join(",") });
  }, [list, p, ready]);

  const set = (id: ItemId, n: number) => {
    const l = { ...list };
    if (n <= 0) delete l[id];
    else l[id] = n;
    setList(l);
  };
  const ids = ITEMS.map((i) => i.id).filter((i) => list[i]);
  const sum = total(list, p) ?? 0;
  const lines = ids.map((id) => {
    const m = newest(id, p);
    const [now, was] = [price(id, p, m)!, price(id, p, m - 12)];
    return { id, now, was, cost: now * list[id]!, m };
  });
  const big = [...lines].sort((a, b) => b.cost - a.cost)[0];
  // Last year is only compared for what had a price then.
  const both = lines.filter((l) => l.was != null);
  const missing = lines.filter((l) => l.was == null);
  const [nowSum, wasSum] = [both.reduce((s, l) => s + l.cost, 0), both.reduce((s, l) => s + l.was! * list[l.id]!, 0)];
  const all = provinces.map((_, q) => total(list, q));
  const cheap = all.reduce((b: number, v, q) => (v !== null && v < (all[b] ?? Infinity) ? q : b), 0);
  return (
    <section className="blue plain">
      <h1 aria-live="polite">{ids.length ? `Belanjaan ini ${near(sum)} di ${provinces[p].name}` : "Daftar belanjanya masih kosong"}</h1>
      <p className="lead">
        {!ids.length
          ? "Tambah bahan di bawah."
          : `${cheap === p ? "Ini provinsi termurah untuk daftar ini." : `Di ${provinces[cheap].name}, yang termurah, harganya ${near(all[cheap]!)}.`} ${
              both.length ? `Setahun lalu ${missing.length ? `(tanpa ${missing.map((l) => itemOf(l.id).name.toLowerCase()).join(" dan ")}) ` : ""}${near(wasSum)}, ${Math.abs(nowSum / wasSum - 1) < 0.005 ? "sama dengan sekarang" : `sekarang ${nowSum > wasSum ? "naik" : "turun"} ${pc(nowSum / wasSum - 1)}`}.` : ""
            }`}
      </p>
      <div className="shop">
        <div className="list">
          <Province label="Belanja di" value={p} onChange={setP} />
          <ul>
            {ITEMS.map((i) => {
              const n = list[i.id] ?? 0;
              const l = lines.find((q) => q.id === i.id);
              return (
                <li key={i.id} className={n ? "" : "off"}>
                  <span>
                    {i.name}
                    <small>{near(price(i.id, p, newest(i.id, p))!)} per kilo</small>
                  </span>
                  <div className="step">
                    <button type="button" aria-label={`Kurangi ${i.name}`} disabled={!n} onClick={() => set(i.id, next(n, false))}>
                      −
                    </button>
                    <output>{n ? kg(n) : "0"}</output>
                    <button type="button" aria-label={`Tambah ${i.name}`} onClick={() => set(i.id, next(n, true))}>
                      +
                    </button>
                  </div>
                  <b>{l ? rp(l.cost, 100) : ""}</b>
                </li>
              );
            })}
          </ul>
        </div>
        {ids.length > 0 && (
          <div className="stackbox">
            <div className="stack" aria-hidden="true">
              {[...lines].sort((a, b) => a.cost - b.cost).map((l) => (
                <div key={l.id} className={l === big ? "big" : ""} style={{ flexGrow: l.cost / sum }}>
                  {l.cost / sum > 0.055 && (
                    <>
                      <span>{itemOf(l.id).name}</span>
                      <b>{pc(l.cost / sum)}</b>
                    </>
                  )}
                </div>
              ))}
            </div>
            <p>
              {itemOf(big.id).name} memakan {pc(big.cost / sum)} dari total.
            </p>
          </div>
        )}
      </div>
      {ids.length > 0 && (
        <>
          <h2>Daftar yang sama di 34 provinsi</h2>
          <Columns label="Total belanja di tiap provinsi" values={all} picked={p} onPick={setP} />
          <p className="small">Memakai harga terbaru tiap provinsi, paling baru {monthName(Math.max(...lines.map((l) => l.m)))}.</p>
        </>
      )}
    </section>
  );
}
