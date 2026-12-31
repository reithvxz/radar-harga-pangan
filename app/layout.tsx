import "./globals.css";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Shell } from "@/components/shell";

const sans = localFont({ src: "../node_modules/@fontsource-variable/onest/files/onest-latin-wght-normal.woff2", weight: "100 900", variable: "--sans" });

export const metadata: Metadata = {
  title: { default: "Radar Harga Pangan", template: "%s | Radar Harga Pangan" },
  description: "Harga sembilan bahan pangan di 34 provinsi, dalam satu peta 3D. Cek harga wajar, hitung belanjaan, dan lihat musimnya.",
  authors: [{ name: "Okan Athallah Maredith", url: "https://github.com/reithvxz" }],
};
export const viewport: Viewport = { themeColor: "#2230e8" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={sans.variable}>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
