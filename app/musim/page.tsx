import type { Metadata } from "next";
import { Musim } from "@/components/musim";

export const metadata: Metadata = { title: "Musim", description: "Bulan yang biasanya murah dan mahal untuk sembilan bahan pangan." };

export default function Page() {
  return <Musim />;
}
