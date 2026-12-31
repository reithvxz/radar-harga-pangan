"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { dec, isItem, itemOf, LAST, monthName, months, nation, near, pc, price, provinces, provinceAt, row, scaleOf, thin, type ItemId } from "@/lib/data";
import { readHash, writeHash } from "@/lib/hash";
import { Items } from "./ui";
import type { MapScene } from "./map-scene";

export function Peta() {
  const [id, setId] = useState<ItemId>("cabai");
  const [m, setM] = useState(LAST);
  const [sel, setSel] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const [broken, setBroken] = useState(false);
  const [life, setLife] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tags = useRef<HTMLDivElement>(null);
  const scene = useRef<MapScene | null>(null);

  const now = useMemo(() => row(id, m), [id, m]);
  const nat = nation(id);
  const order = useMemo(() => now.map((v, p) => ({ v, p })).filter((q): q is { v: number; p: number } => q.v !== null).sort((a, b) => a.v - b.v), [now]);
  const [lo, hi] = [order[0], order[order.length - 1]];
  const item = itemOf(id).name;
  const s = scaleOf(id);

  useEffect(() => {
    const h = readHash();
    const b = h.get("bahan");
    if (isItem(b)) setId(b);
    const k = months.indexOf(h.get("bulan") ?? "");
    if (k >= 0) setM(k);
    if (h.get("daerah")) setSel(provinceAt(h.get("daerah"), "Jawa Timur"));
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready && (id !== "cabai" || m !== LAST || sel !== null)) writeHash({ bahan: id, bulan: months[m], ...(sel !== null ? { daerah: provinces[sel].name } : {}) });
  }, [id, m, sel, ready]);

  const labels = useMemo(() => {
    const l = sel !== null ? [sel] : lo ? [hi.p, lo.p] : [];
    return over !== null && !l.includes(over) ? [...l, over] : l;
  }, [sel, over, lo, hi]);
  const state = useMemo(
    () => ({
      values: now.map((v) => (v === null ? null : { h: Math.max(0, Math.min(1.15, (v - s.lo) / (s.hi - s.lo))), hot: Math.max(0, Math.min(1, (v / nat[m]! - 1) / s.dev)) })),
      tags: labels, picked: sel,
    }),
    [now, s, nat, m, labels, sel],
  );
  const latest = useRef(state);
  latest.current = state;

  useEffect(() => {
    let gone = false;
    const el = canvas.current!;
    const lost = (e: Event) => {
      e.preventDefault();
      setLife((n) => n + 1);
    };
    el.addEventListener("webglcontextlost", lost);
    import("./map-scene").then(({ MapScene }) => {
      if (gone) return;
      try {
        scene.current = new MapScene(
          el, (p) => setSel((q) => (q === p ? null : p)), setOver,
          (spots) => {
            for (const t of tags.current?.children ?? []) {
              const e = t as HTMLElement;
              const at = spots.get(Number(e.dataset.p));
              if (!at) continue;
              const w = e.offsetWidth / 2 + 6;
              const x = Math.max(w, Math.min(el.clientWidth - w, at[0]));
              const seen = at[0] > -10 && at[0] < el.clientWidth + 10;
              e.style.opacity = seen ? "1" : "0";
              e.style.transform = `translate(${x}px, ${Math.max(e.offsetHeight + 26, at[1])}px) translate(-50%, -100%)`;
              e.style.setProperty("--dx", `${at[0] - x}px`);
            }
          },
        );
        scene.current.show(latest.current);
        if (el.clientWidth <= 760) scene.current.goTo(provinceAt("Jawa Timur", ""));
      } catch {
        setBroken(true);
      }
    });
    return () => {
      gone = true;
      el.removeEventListener("webglcontextlost", lost);
      scene.current?.dispose();
      scene.current = null;
    };
  }, [life]);
  useEffect(() => scene.current?.show(state), [state]);
  useEffect(() => {
    if (sel !== null) scene.current?.goTo(sel);
  }, [sel]);

  const full = nat.map((v, k) => k).filter((k) => nat[k] !== null && !thin[k]);
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => {
      const next = full.find((k) => k > m);
      if (next === undefined) setPlaying(false);
      else setM(next);
    }, 520);
    return () => clearTimeout(t);
  });

  const top = Math.max(...nat.map((v) => v ?? 0));
  const mine = sel !== null ? now[sel] : null;
  const times = lo ? hi.v / lo.v : 0;
  const title = !lo
    ? `Tidak ada data ${item.toLowerCase()} untuk ${monthName(m)}`
    : sel !== null
      ? mine === null
        ? `Tidak ada data ${item.toLowerCase()} di ${provinces[sel].name}`
        : `${item} di ${provinces[sel].name} ${near(mine)} per kilo`
      : times >= 1.5
        ? `${item} di ${provinces[hi.p].name} ${dec(times)} kali harga di ${provinces[lo.p].name}`
        : `${item} paling mahal di ${provinces[hi.p].name}, beda ${near(hi.v - lo.v)} dari ${provinces[lo.p].name}`;
  const diff = mine !== null ? mine / nat[m]! - 1 : 0;

  return (
    <>
      <section className="blue map-page">
        <h1 aria-live="polite">{title}</h1>
        <Items value={id} onChange={setId} />
        <p className="sub">
          {monthName(m)}.{" "}
          {mine !== null
            ? Math.abs(diff) < 0.01 ? "Sama dengan harga tengah Indonesia." : `${pc(diff)} ${diff > 0 ? "di atas" : "di bawah"} harga tengah Indonesia.`
            : nat[m] !== null ? `Harga tengah Indonesia ${near(nat[m]!)} per kilo.` : "Bulan ini tidak ada pasar yang melapor."}
          {thin[m] && nat[m] !== null && " Hanya sedikit pasar yang melapor bulan ini."}
          {sel !== null && (
            <button type="button" className="text" onClick={() => setSel(null)}>
              Lihat semua daerah
            </button>
          )}
        </p>
        <div className="map">
          <canvas key={life} ref={canvas} role="img" aria-label={`Peta harga ${item.toLowerCase()} per provinsi. Daftar angkanya ada di bawah.`} />
          <div className="tags" ref={tags} aria-hidden="true">
            {labels.map((p) => (
              <div key={p} data-p={p} className={p === over && p !== sel ? "over" : ""}>
                {provinces[p].name}
                <b>{now[p] === null ? "tidak ada data" : near(now[p]!)}</b>
              </div>
            ))}
          </div>
          {broken && <p className="note">Browser ini tidak bisa menggambar peta 3D. Semua angkanya ada di daftar di bawah.</p>}
        </div>
        <p className="legend">
          <span className="phone">Geser petanya ke samping. </span>Makin tinggi, makin mahal. <i /> Oranye: jauh di atas harga tengah bulan itu.
        </p>
        <div className="time">
          <button
            type="button" className="btn"
            onClick={() => {
              if (!playing && m >= full[full.length - 1]) setM(full[0]);
              setPlaying(!playing);
            }}
          >
            {playing ? "Berhenti" : "Putar"}
          </button>
          <div className="months">
            <div className="bars" aria-hidden="true">
              {nat.map((v, k) => (
                <i key={k} className={`${k === m ? "on" : ""} ${thin[k] ? "thin" : ""}`} style={{ height: v === null ? 3 : `${(v / top) * 100}%` }} />
              ))}
            </div>
            <input type="range" min={0} max={LAST} value={m} aria-label="Bulan" aria-valuetext={monthName(m)} onChange={(e) => { setPlaying(false); setM(Number(e.target.value)); }} />
            <div className="yrs" aria-hidden="true">
              {months.map((q, k) => (q.endsWith("-01") ? <span key={q} style={{ left: `${(k / months.length) * 100}%` }}>{q.slice(0, 4)}</span> : null))}
            </div>
          </div>
        </div>
      </section>
      <section className="white">
        <h2>
          {item} di {order.length} provinsi, {monthName(m)}
        </h2>
        {order.length ? (
          <ol className="ranks">
            {order.map((q) => (
              <li key={q.p}>
                <button type="button" aria-pressed={q.p === sel} onClick={() => { setSel(q.p === sel ? null : q.p); scrollTo({ top: 0, behavior: "smooth" }); }}>
                  <span>{provinces[q.p].name}</span>
                  <b>{near(q.v)}</b>
                  <i style={{ width: `${(q.v / hi.v) * 100}%` }} />
                </button>
              </li>
            ))}
          </ol>
        ) : (
          <p>Pilih bulan lain di atas. Data cabai keriting kosong dari Juli 2023 sampai Juni 2026.</p>
        )}
      </section>
    </>
  );
}
