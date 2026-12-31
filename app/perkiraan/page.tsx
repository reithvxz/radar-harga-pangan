import type { Metadata } from "next";
import { Perkiraan } from "@/components/perkiraan";

export const metadata: Metadata = { title: "Perkiraan", description: "Rentang harga satu bulan ke depan, lengkap dengan catatan melesetnya." };

export default function Page() {
  return <Perkiraan />;
}
