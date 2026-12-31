"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { LAST, monthName } from "@/lib/data";

const NAV = [
  ["/", "Peta"],
  ["/dapat-segini", "Dapat segini"],
  ["/cek-harga", "Cek harga"],
  ["/belanjaan", "Belanjaan"],
  ["/musim", "Musim"],
  ["/perkiraan", "Perkiraan"],
  ["/cara-kerja", "Cara kerja"],
];

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname().replace(/\/$/, "") || "/";
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, []);
  return (
    <>
      <a className="skip" href="#isi">
        Langsung ke isi
      </a>
      <header>
        <Link href="/" className="name">
          Radar Harga Pangan
        </Link>
        <button type="button" className="menu" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
          {open ? "Tutup" : "Menu"}
        </button>
        <nav id="menu" aria-label="Halaman" className={open ? "open" : ""}>
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined} onClick={() => setOpen(false)}>
              {label}
            </Link>
          ))}
        </nav>
      </header>
      <main id="isi" tabIndex={-1}>
        {children}
      </main>
      <footer>
        <p>Harga terbaru: {monthName(LAST)}. Datanya bulanan, bukan harga hari ini.</p>
        <p>
          Data: <a href="https://data.humdata.org/dataset/wfp-food-prices-for-indonesia">World Food Programme</a>, dari BPS dan PIHPS Bank Indonesia. Dibuat oleh <a href="https://github.com/reithvxz">Okan Athallah Maredith</a>.
        </p>
      </footer>
    </>
  );
}
