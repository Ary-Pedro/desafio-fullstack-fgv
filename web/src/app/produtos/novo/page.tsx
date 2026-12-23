import type { Metadata } from "next";
import { TelaNovoProduto } from "@/components/telas/TelaNovoProduto";

export const metadata: Metadata = { title: "Produtos · FGV Conhecimento" };

export default async function Page({ searchParams }: { searchParams: Promise<{ busca?: string | string[] }> }) {
  const { busca } = await searchParams;
  return <TelaNovoProduto busca={typeof busca === "string" ? busca : undefined} />;
}
