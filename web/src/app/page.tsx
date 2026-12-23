import type { Metadata } from "next";
import { TelaPedidos } from "@/components/telas/TelaPedidos";
import { filtroDoEndereco, type Parametros } from "@/lib/filtros";

export const metadata: Metadata = { title: "Pedidos · FGV Conhecimento" };

export default async function Page({ searchParams }: { searchParams: Promise<Parametros> }) {
  return <TelaPedidos filtroInicial={filtroDoEndereco(await searchParams)} />;
}
