import type { Metadata } from "next";
import { Belanja } from "@/components/belanja";

export const metadata: Metadata = { title: "Belanjaan", description: "Hitung daftar belanjamu dan bandingkan di 34 provinsi." };

export default function Page() {
  return <Belanja />;
}
