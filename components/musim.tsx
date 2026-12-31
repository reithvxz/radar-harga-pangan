"use client";

import { useEffect, useState } from "react";
import { eid, isItem, itemOf, MON, monthName, months, nation, near, pc, season, thin, type ItemId } from "@/lib/data";
import { readHash, writeHash } from "@/lib/hash";
import { Items } from "./ui";

const YEARS = [...new Set(months.map((m) => m.slice(0, 4)))];
const LONG = Array.from({ length: 12 }, (_, i) => monthName(i).split(" ")[0]);

export function Musim() {
  const [id, setId] = useState<ItemId>("bawang-merah");
  const [ready, setReady] = useState(false);
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    const b = readHash().get("bahan");
    if (isItem(b)) setId(b);
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) writeHash({ bahan: id });
  }, [id, ready]);

  const s = season(id);
  const nat = nation(id);
  const top = Math.max(0.04, ...s.map((v) => Math.abs(v ?? 0)));
  const avg = MON.map((_, k) => {
    const l = s.filter((v, m): v is number => v !== null && m % 12 === k);
    return { n: l.length, v: l.length >= 3 ? l.reduce((a, b) => a + b, 0) / l.length : null, up: l.filter((v) => v > 0).length };
  });
  const known = avg.map((a, k) => ({ ...a, k })).filter((a): a is typeof a & { v: number } => a.v !== null).sort((a, b) => a.v - b.v);
  const [low, high] = [known[0], known[known.length - 1]];
  const fest = [...eid].filter((m) => s[m] !== null);
  const up = fest.filter((m) => s[m]! > 0.005).length;
  const item = itemOf(id).name;
  const flat = high.v - low.v < 0.03;
  const show = at !== null && s[at] !== null ? at : null;
  return (
    <>
      <section className="blue plain">
        <h1 aria-live="polite">{flat ? `${item} hampir tidak punya musim` : `${item} biasanya murah di ${LONG[low.k]}, mahal di ${LONG[high.k]}`}</h1>
        <Items value={id} onChange={setId} />
        <p className="lead">
          {flat ? "Sepanjang tahun rata-ratanya cuma bergeser sedikit." : `Rata-rata ${pc(low.v)} di bawah normal di ${LONG[low.k]}, dan ${pc(high.v)} di atas normal di ${LONG[high.k]}.`} Di bulan Lebaran, harganya di atas normal pada {up} dari {fest.length} tahun.
        </p>
        <div className="season" onPointerLeave={() => setAt(null)}>
          <div className="head" aria-hidden="true">
            <span />
            {MON.map((m) => (
              <span key={m}>{m}</span>
            ))}
          </div>
          {YEARS.map((y, r) => (
            <div className="yr" key={y}>
              <span>{y}</span>
              {MON.map((_, k) => {
                const m = r * 12 + k;
                const v = s[m] ?? null;
                return (
                  <div
                    key={k} className={`${eid.has(m) ? "eid" : ""} ${show === m ? "on" : ""}`} onPointerEnter={() => setAt(m)} onPointerDown={() => setAt(m)}
                    title={v === null ? undefined : `${monthName(m)}: ${near(nat[m]!)}`}
                  >
                    {v !== null && <i className={v > 0 ? "up" : "down"} style={{ height: `${Math.max(2, (Math.abs(v) / top) * 48)}%` }} />}
                    <span className="hide">{v === null ? "tidak ada data" : `${monthName(m)} ${pc(v)} ${v > 0 ? "di atas" : "di bawah"} normal`}</span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <p className="legend" aria-live="polite">
          {show !== null ? (
            `${monthName(show)}: ${near(nat[show]!)} per kilo, ${pc(s[show]!)} ${s[show]! > 0 ? "di atas" : "di bawah"} normal${eid.has(show) ? ", bulan Lebaran" : ""}.`
          ) : (
            <>
              <i /> Oranye di atas normal, putih di bawah. Kotak bergaris: bulan Lebaran.
            </>
          )}
        </p>
      </section>
      <section className="white">
        <h2>Cara membacanya</h2>
        <p>Normal artinya rata-rata 13 bulan di sekitarnya, jadi kenaikan harga dari tahun ke tahun tidak dihitung sebagai musim. Tinggi batang hanya sebanding untuk bahan yang sama.</p>
        <p>
          Datanya baru {Math.max(...avg.map((a) => a.n))} tahun untuk bahan ini. Itu cukup untuk melihat kebiasaan, tapi belum cukup untuk memastikan tahun depan sama. {thin.filter(Boolean).length} bulan dengan sedikit pasar tidak ikut dihitung.
        </p>
      </section>
    </>
  );
}
