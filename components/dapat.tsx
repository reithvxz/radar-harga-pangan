"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { dec, isItem, itemOf, LAST, monthName, near, newest, price, provinceAt, provinces, rp, weight, type ItemId } from "@/lib/data";
import { readHash, writeHash } from "@/lib/hash";
import type { PileScene } from "./pile-scene";
import { Items, Province } from "./ui";

/** Both piles together stay under this many pieces, so that the physics runs smoothly on a phone. */
const LIMIT = 420;

export function Dapat() {
  const [id, setId] = useState<ItemId>("cabai");
  const [money, setMoney] = useState(50000);
  const [a, setA] = useState(provinceAt("Jawa Timur", ""));
  const [b, setB] = useState(provinceAt("Maluku", ""));
  const [ready, setReady] = useState(false);
  const [broken, setBroken] = useState(false);
  const [life, setLife] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<PileScene | null>(null);

  useEffect(() => {
    const h = readHash();
    const i = h.get("bahan");
    if (isItem(i)) setId(i);
    const u = Number(h.get("uang"));
    if (u >= 10000 && u <= 200000) setMoney(Math.round(u / 5000) * 5000);
    setA(provinceAt(h.get("a"), "Jawa Timur"));
    setB(provinceAt(h.get("b"), "Maluku"));
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) writeHash({ bahan: id, uang: String(money), a: provinces[a].name, b: provinces[b].name });
  }, [id, money, a, b, ready]);

  const item = itemOf(id);
  const side = [a, b].map((p) => {
    const m = newest(id, p);
    const v = price(id, p, m)!;
    return { p, m, v, g: (money / v) * 1000 };
  });
  const per = useMemo(() => {
    let k = 1;
    while ((side[0].g + side[1].g) / (item.grams * k) > LIMIT) k++;
    return item.grams * k;
  }, [side[0].g, side[1].g, item]);
  const counts = side.map((s) => Math.max(1, Math.round(s.g / per)));
  const latest = useRef({ id, counts });
  latest.current = { id, counts };

  useEffect(() => {
    let gone = false;
    const el = canvas.current!;
    const lost = (e: Event) => {
      e.preventDefault();
      setLife((n) => n + 1);
    };
    el.addEventListener("webglcontextlost", lost);
    import("./pile-scene")
      .then(({ PileScene }) => PileScene.make(el))
      .then((s) => {
        if (gone) return s.dispose();
        scene.current = s;
        s.show(latest.current.id, latest.current.counts);
      })
      .catch(() => setBroken(true));
    return () => {
      gone = true;
      el.removeEventListener("webglcontextlost", lost);
      scene.current?.dispose();
      scene.current = null;
    };
  }, [life]);
  useEffect(() => {
    if (ready) scene.current?.show(id, counts);
  }, [id, counts[0], counts[1], ready]);

  const [more, less] = side[0].g >= side[1].g ? side : [side[1], side[0]];
  const times = more.g / less.g;
  return (
    <>
      <section className="blue two">
        <h1 className="hide">
          {rp(money)} dapat {item.name.toLowerCase()} seberapa banyak?
        </h1>
        <canvas key={life} ref={canvas} aria-hidden="true" />
        {side.map((s, k) => (
          <div className="half" key={k}>
            <p className="huge">
              {weight(s.g).split(" ")[0]}
              <span> {weight(s.g).split(" ")[1]}</span>
            </p>
            <Province label={`${near(s.v)} per kilo di`} value={s.p} onChange={k ? setB : setA} />
            {s.m !== LAST && <p className="small">Harga {monthName(s.m)}</p>}
          </div>
        ))}
        {broken && <p className="note">Browser ini tidak bisa menggambar tumpukannya. Angkanya tetap benar.</p>}
        <div className="panel">
          <label className="money">
            <span>Uang belanja</span>
            <output>{rp(money)}</output>
            <input type="range" min={10000} max={200000} step={5000} value={money} onChange={(e) => setMoney(Number(e.target.value))} aria-valuetext={rp(money)} style={{ ["--p" as string]: `${((money - 10000) / 190000) * 100}%` }} />
          </label>
          <Items value={id} onChange={setId} />
        </div>
      </section>
      <section className="white">
        <h2 aria-live="polite">
          {a === b || times < 1.02 ? "Hasilnya hampir sama" : times >= 1.5 ? `Di ${provinces[more.p].name} dapat ${dec(times)} kali lebih banyak` : `Di ${provinces[more.p].name} dapat ${weight(more.g - less.g)} lebih banyak`}
        </h2>
        <p>
          Di gambar, satu {item.one} mewakili {weight(per)}. Itu berat bulat supaya tumpukannya mudah dibandingkan, bukan berat sebenarnya di pasar.
        </p>
      </section>
    </>
  );
}
