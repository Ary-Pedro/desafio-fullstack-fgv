import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TelaEditarPedido } from "@/components/telas/TelaEditarPedido";

export const metadata: Metadata = { title: "Editar pedido · FGV Conhecimento" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const codPedido = Number(id);
  // Se o código no endereço não for um número inteiro positivo, mostra a página 404 sem consultar a API.
  if (!Number.isInteger(codPedido) || codPedido <= 0) notFound();
  return <TelaEditarPedido codPedido={codPedido} />;
}
