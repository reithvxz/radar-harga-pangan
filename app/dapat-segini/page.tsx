import type { Metadata } from "next";
import { Dapat } from "@/components/dapat";

export const metadata: Metadata = { title: "Dapat segini", description: "Lihat sebanyak apa belanjaanmu di dua provinsi dengan uang yang sama." };

export default function Page() {
  return <Dapat />;
}
