import type { Metadata } from "next";
import { Cek } from "@/components/cek";

export const metadata: Metadata = { title: "Cek harga", description: "Ketik harga yang ditawarkan, lalu lihat apakah itu murah, wajar, atau mahal." };

export default function Page() {
  return <Cek />;
}
