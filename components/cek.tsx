"use client";

import { useEffect, useState } from "react";
import { forecast, isItem, itemOf, judge, monthName, near, pc, price, provinceAt, provinces, rp, type ItemId } from "@/lib/data";
import { readHash, writeHash } from "@/lib/hash";
import { Columns, Item, Province } from "./ui";

export function Cek() {
  const [id, setId] = useState<ItemId>("cabai");
  const [p, setP] = useState(provinceAt("Jawa Timur", ""));
  const [text, setText] = useState("60000");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const h = readHash();
    const b = h.get("bahan");
    if (isItem(b)) setId(b);
    setP(provinceAt(h.get("daerah"), "Jawa Timur"));
    if (/^\d{1,7}$/.test(h.get("harga") ?? "")) setText(h.get("harga")!);
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) writeHash({ bahan: id, daerah: provinces[p].name, harga: text });
  }, [id, p, text, ready]);

  const offer = Number(text);
  const j = judge(id, p, offer);
  const item = itemOf(id).name.toLowerCase();
  const odd = offer > 0 && (offer < j.low / 4 || offer > j.high * 6);
  return (
    <section className="blue plain">
      <h1 aria-live="polite">{offer <= 0 ? "Berapa harga yang ditawarkan?" : odd ? "Cek lagi angkanya, harus harga per kilo" : `${rp(offer)} itu ${j.verdict}`}</h1>
      <p className="lead">
        Di {j.n} pasar {provinces[p].name}, {item} {j.low === j.high ? near(j.low) : `${near(j.low)} sampai ${near(j.high)}`} per kilo.
        {offer > j.high && !odd && ` Tawaran ini ${pc(offer / j.high - 1)} di atas pasar termahal.`}
        {offer > 0 && offer < j.low && !odd && ` Tawaran ini ${pc(1 - offer / j.low)} di bawah pasar termurah.`}
      </p>
      <div className="form">
        <Item value={id} onChange={setId} />
        <Province label="Daerah" value={p} onChange={setP} />
        <label className="field">
          <span>Harga per kilo</span>
          <span className="rp">
            <input inputMode="numeric" autoComplete="off" value={text ? new Intl.NumberFormat("id-ID").format(Number(text)) : ""} onChange={(e) => setText(e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 7))} />
          </span>
        </label>
      </div>
      <Columns label={`Harga ${item} di tiap provinsi`} values={provinces.map((_, q) => price(id, q, j.m))} picked={p} onPick={setP} line={offer > 0 && !odd ? offer : undefined} lineLabel={`Tawaran ${rp(offer)}`} />
      <p className="small">
        Harga pasarnya dari {monthName(j.m)}. Dalam sebulan, harga {item} biasa bergerak sampai {pc(forecast[id].usual)}, jadi di bawah {near(j.lo)} baru disebut murah, dan di atas {near(j.hi)} baru disebut mahal.
      </p>
    </section>
  );
}
