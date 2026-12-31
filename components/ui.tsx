"use client";

import { useState } from "react";
import { ITEMS, near, provinces, type ItemId } from "@/lib/data";

export function Items({ value, onChange }: { value: ItemId; onChange: (id: ItemId) => void }) {
  return (
    <div className="items" role="group" aria-label="Bahan">
      {ITEMS.map((i) => (
        <button type="button" key={i.id} aria-pressed={i.id === value} onClick={() => onChange(i.id)}>
          {i.name}
        </button>
      ))}
    </div>
  );
}

const sorted = provinces.map((p, i) => ({ ...p, i })).sort((a, b) => a.name.localeCompare(b.name, "id"));
export function Province({ value, onChange, label }: { value: number; onChange: (p: number) => void; label: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {sorted.map((p) => (
          <option key={p.key} value={p.i}>
            {p.name}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Item({ value, onChange }: { value: ItemId; onChange: (id: ItemId) => void }) {
  return (
    <label className="field">
      <span>Bahan</span>
      <select value={value} onChange={(e) => onChange(e.target.value as ItemId)}>
        {ITEMS.map((i) => (
          <option key={i.id} value={i.id}>
            {i.name}
          </option>
        ))}
      </select>
    </label>
  );
}

/** One pillar per province, cheapest first, all standing on zero. */
export function Columns({ values, picked, onPick, line, lineLabel, label }: { values: (number | null)[]; picked: number; onPick: (p: number) => void; line?: number; lineLabel?: string; label: string }) {
  const [over, setOver] = useState<number | null>(null);
  const list = values.map((v, p) => ({ v, p })).filter((q): q is { v: number; p: number } => q.v !== null).sort((a, b) => a.v - b.v);
  const top = Math.max(...list.map((q) => q.v), line ?? 0) * 1.04;
  const show = over ?? picked;
  const at = list.findIndex((q) => q.p === show);
  return (
    <figure className="columns">
      <div className="bars" role="group" aria-label={label} onPointerLeave={() => setOver(null)}>
        {list.map((q) => (
          <button
            type="button" key={q.p} aria-pressed={q.p === picked} aria-label={`${provinces[q.p].name}, ${near(q.v)}`} onClick={() => onPick(q.p)} onPointerEnter={(e) => e.pointerType === "mouse" && setOver(q.p)}
          >
            <i style={{ height: `${(q.v / top) * 100}%` }} />
          </button>
        ))}
        {line !== undefined && (
          <div className="line" style={{ bottom: `${(line / top) * 100}%` }}>
            <span>{lineLabel}</span>
          </div>
        )}
      </div>
      {at >= 0 && (
        <figcaption style={{ ["--at" as string]: `${((at + 0.5) / list.length) * 100}%` }} className={at > list.length * 0.62 ? "right" : at < list.length * 0.38 ? "left" : ""}>
          <b>{provinces[show].name}</b> {near(list[at].v)}, termurah ke-{at + 1} dari {list.length}
        </figcaption>
      )}
    </figure>
  );
}
