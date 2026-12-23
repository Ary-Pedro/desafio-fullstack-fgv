import type { Metadata } from "next";
import { TelaNovoProduto } from "@/components/telas/TelaNovoProduto";

export const metadata: Metadata = { title: "Produtos · FGV Conhecimento" };

export default function Page() {
  return <TelaNovoProduto />;
}
