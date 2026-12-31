"use client";

import { useEffect, useState } from "react";
import { dec, forecast, isItem, itemOf, ITEMS, LAST, MON, monthName, months, near, newest, pc, price, provinceAt, provinces, type ItemId } from "@/lib/data";
import { readHash, writeHash } from "@/lib/hash";
import { Item, Province } from "./ui";

export function Perkiraan() {
  const [id, setId] = useState<ItemId>("bawang-merah");
  const [p, setP] = useState(provinceAt("Jawa Timur", ""));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const h = readHash();
    const b = h.get("bahan");
    if (isItem(b)) setId(b);
    setP(provinceAt(h.get("daerah"), "Jawa Timur"));
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) writeHash({ bahan: id, daerah: provinces[p].name });
  }, [id, p, ready]);
  const used = ITEMS.filter((i) => forecast[i.id].model).map((i) => i.name.toLowerCase());
  const f = forecast[id];
  const g = f.next[p];
  const item = itemOf(id);
  const span = Array.from({ length: 24 }, (_, k) => LAST - 23 + k);
  const vals = span.map((m) => price(id, p, m));
  const top = Math.max(...vals.map((v) => v ?? 0), g?.[2] ?? 0) * 1.05;
  const old = newest(id, p);
  return (
    <>
      <section className="blue plain">
        <h1 aria-live="polite">{g ? `${item.name} di ${provinces[p].name}, ${monthName(LAST + 1)}: ${near(g[0])} sampai ${near(g[2])}` : `Belum bisa memperkirakan ${item.name.toLowerCase()} di ${provinces[p].name}`}</h1>
        <p className="lead">
          {g
            ? f.model ? `Titik tengahnya ${near(g[1])}. Bulan ${monthName(LAST)} harganya ${near(price(id, p, LAST)!)}.` : `Titik tengahnya ${near(g[1])}, sama dengan ${monthName(LAST)}. Situs ini tidak menebak naik atau turun, karena model yang diuji tidak terbukti lebih baik dari itu.`
            : `Harga terakhirnya dari ${monthName(old)}, ${near(price(id, p, old)!)} per kilo. Perkiraan satu bulan butuh harga ${monthName(LAST)}.`}
        </p>
        <div className="form">
          <Item value={id} onChange={setId} />
          <Province label="Daerah" value={p} onChange={setP} />
        </div>
        <div className="fan" role="img" aria-label={`Harga 24 bulan terakhir${g ? ` dan rentang ${near(g[0])} sampai ${near(g[2])} untuk ${monthName(LAST + 1)}` : ""}`}>
          {span.map((m, k) => (
            <div key={m}>
              {vals[k] !== null && <i style={{ height: `${(vals[k]! / top) * 100}%` }} title={`${monthName(m)}: ${near(vals[k]!)}`} />}
              {months[m].endsWith("-01") || k === 0 ? <span>{`${MON[m % 12]} ${months[m].slice(0, 4)}`}</span> : null}
            </div>
          ))}
          <div className="next">
            {g && (
              <>
                <i style={{ height: `${((g[2] - g[0]) / top) * 100}%`, bottom: `${(g[0] / top) * 100}%` }} />
                <em style={{ bottom: `${(g[2] / top) * 100}%` }}>{near(g[2])}</em>
                <em className="lo" style={{ bottom: `${(g[0] / top) * 100}%` }}>
                  {near(g[0])}
                </em>
              </>
            )}
            <span>{MON[(LAST + 1) % 12]}</span>
          </div>
        </div>
      </section>
      <section className="white">
        <h2>Seberapa sering rentangnya benar</h2>
        <p>
          Rentang untuk {item.name.toLowerCase()} memuat harga asli pada {pc(f.inside)} dari semua ujian sejak 2025, selama {f.months} bulan. Targetnya 80%.
          {f.inside < 0.78 && " Untuk bahan ini rentangnya sedikit terlalu sempit."}
        </p>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Bahan</th>
                <th scope="col">Meleset kalau menebak sama saja</th>
                <th scope="col">Meleset kalau memakai model</th>
                <th scope="col">Rentang benar</th>
              </tr>
            </thead>
            <tbody>
              {ITEMS.map((i) => {
                const q = forecast[i.id];
                return (
                  <tr key={i.id} className={i.id === id ? "on" : ""}>
                    <th scope="row">{i.name}</th>
                    <td>{dec(q.test[0])}%</td>
                    <td>{dec(q.test[1])}%</td>
                    <td>{pc(q.inside)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p>Angkanya rata-rata selisih dari harga asli di 34 provinsi sejak 2025. Cabai keriting hanya bisa diuji {forecast.cabai.months} bulan, karena datanya kosong sampai Juni 2026.</p>
        <p>
          Model terlihat sedikit lebih baik untuk beberapa bahan, tapi aturannya dibuat ketat: model harus menang di 95 dari 100 pengacakan bulan pada data 2022 sampai 2024. {used.length ? `Yang lolos: ${used.join(", ")}.` : "Tidak ada yang lolos."}
        </p>
      </section>
    </>
  );
}
