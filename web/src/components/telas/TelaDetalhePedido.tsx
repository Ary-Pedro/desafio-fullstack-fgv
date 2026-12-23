"use client";

import { TopoPedido } from "@/components/pedido/TopoPedido";
import { Button } from "@/components/ui/Button";
import { usePedido } from "@/hooks/usePedido";
import { formatarData, formatarMoeda, formatarQuantidade, mascaraCnpj } from "@/lib/mascaras";

export function TelaDetalhePedido({ codPedido }: { codPedido: number }) {
  const { pedido, carregando, erro } = usePedido(codPedido);

  return (
    <div className="flex flex-col gap-6">
      <TopoPedido
        titulo={`Pedido ${codPedido}`}
        atalho={pedido ? { href: `/pedidos/${codPedido}/editar`, rotulo: "Editar pedido" } : undefined}
        carregando={carregando}
        erro={erro}
      />

      {pedido && (
        <>
          <section className="grid gap-4 rounded-lg border border-borda bg-cartao p-5 sm:grid-cols-3">
            <div>
              <p className="text-sm text-texto-secundario">Cliente</p>
              <p className="font-medium">{pedido.cliente.nome}</p>
            </div>
            <div>
              <p className="text-sm text-texto-secundario">CNPJ</p>
              <p className="font-medium tabular-nums">{mascaraCnpj(pedido.cliente.cnpj)}</p>
            </div>
            <div>
              <p className="text-sm text-texto-secundario">Data do pedido</p>
              <p className="font-medium tabular-nums">{formatarData(pedido.dataPedido)}</p>
            </div>
          </section>

          <section aria-labelledby="titulo-itens" className="rounded-lg border border-borda bg-cartao">
            <h2 id="titulo-itens" className="border-b border-borda px-5 py-4 text-lg font-semibold">Itens</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-texto-secundario">
                  <tr className="border-b border-borda">
                    <th scope="col" className="px-5 py-3 text-left font-medium">Produto</th>
                    <th scope="col" className="px-5 py-3 text-right font-medium">Quantidade</th>
                    <th scope="col" className="px-5 py-3 text-right font-medium">Preço unitário</th>
                    <th scope="col" className="px-5 py-3 text-right font-medium">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {pedido.itens.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-texto-secundario">
                        Nenhum item neste pedido.
                      </td>
                    </tr>
                  ) : (
                    pedido.itens.map((item) => (
                      <tr key={item.codProduto} className="border-b border-borda last:border-0">
                        <td className="px-5 py-3">{item.nomeProduto}</td>
                        <td className="px-5 py-3 text-right tabular-nums">{formatarQuantidade(item.quantidade)}</td>
                        <td className="px-5 py-3 text-right tabular-nums">{formatarMoeda(item.precoUnitario)}</td>
                        <td className="px-5 py-3 text-right tabular-nums">{formatarMoeda(item.subtotal)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-borda px-5 py-4">
              <span className="text-sm text-texto-secundario">Total do pedido</span>
              <span className="text-lg font-semibold tabular-nums">{formatarMoeda(pedido.valorTotal)}</span>
            </div>
          </section>

          <Button variante="secondary" className="self-end print:hidden" onClick={() => window.print()}>
            Imprimir
          </Button>
        </>
      )}
    </div>
  );
}
