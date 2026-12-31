import type { Metadata } from "next";
import { Cara } from "@/components/cara";

export const metadata: Metadata = { title: "Cara kerja", description: "Sumber data, cara menghitung, dan batasannya." };

export default function Page() {
  return <Cara />;
}
