import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TelaEditarPedido } from "@/components/telas/TelaEditarPedido";
import { inteiroPositivo } from "@/lib/filtros";

export const metadata: Metadata = { title: "Editar pedido · FGV Conhecimento" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const codPedido = inteiroPositivo((await params).id);
  // Se o código no endereço não for um número inteiro positivo, mostra a página 404 sem consultar a API.
  if (!codPedido) notFound();
  return <TelaEditarPedido codPedido={codPedido} />;
}
