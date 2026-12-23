import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TelaEditarPedido } from "@/components/telas/TelaEditarPedido";

export const metadata: Metadata = { title: "Editar pedido · FGV Conhecimento" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const codPedido = Number(id);
  if (!Number.isInteger(codPedido) || codPedido <= 0) notFound();
  return <TelaEditarPedido codPedido={codPedido} />;
}
