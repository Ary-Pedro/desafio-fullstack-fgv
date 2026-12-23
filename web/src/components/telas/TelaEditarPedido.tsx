"use client";

import { useEffect, useRef, useState } from "react";
import { LinhaItem } from "@/components/pedido/LinhaItem";
import { ProdutosDisponiveis } from "@/components/pedido/ProdutosDisponiveis";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PainelProdutos } from "@/components/produtos/PainelProdutos";
import { TopoPedido } from "@/components/pedido/TopoPedido";
import { useEdicaoPedido } from "@/hooks/useEdicaoPedido";
import { formatarMoeda } from "@/lib/mascaras";
import type { Item } from "@/lib/types";

export function TelaEditarPedido({ codPedido }: { codPedido: number }) {
  const { pedido, carregando, erro, produtos, ocupado, adicionando, adicionar, alterar, remover } = useEdicaoPedido(codPedido);
  const [aRemover, setARemover] = useState<Item | null>(null);
  const [grudado, setGrudado] = useState(false);
  const sentinela = useRef<HTMLDivElement>(null);
  const temPedido = Boolean(pedido);

  // Observa um ponto invisível no fim da página.
  // Enquanto ele não aparece, a barra do total está presa embaixo e ganha destaque.
  useEffect(() => {
    const el = sentinela.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entrada]) => setGrudado(!entrada.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, [temPedido]);

  async function confirmarRemocao() {
    if (!aRemover) return;
    await remover(aRemover);
    setARemover(null);
    // Com a linha removida, o foco do teclado se perderia. Aqui ele vai para o título da lista de itens.
    setTimeout(() => document.getElementById("titulo-itens")?.focus(), 0);
  }

  return (
    <div className="relative flex flex-col gap-6">
      <TopoPedido
        titulo={`Editar pedido ${codPedido}`}
        atalho={pedido ? { href: `/pedidos/${codPedido}`, rotulo: "Ver pedido" } : undefined}
        carregando={carregando}
        erro={erro}
      />

      {pedido && (
        <>
          <section aria-labelledby="titulo-itens" className="rounded-lg border border-borda bg-cartao">
            <h2 id="titulo-itens" tabIndex={-1} className="border-b border-borda px-5 py-4 text-lg font-semibold">Itens</h2>
            {pedido.itens.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-texto-secundario">
                Nenhum item. Escolha um produto abaixo para incluir.
              </p>
            ) : (
              <ul className="divide-y divide-borda">
                {pedido.itens.map((item) => (
                  <LinhaItem
                    key={item.codProduto}
                    item={item}
                    ocupado={ocupado}
                    aoSalvar={(quantidade, precoUnitario) => alterar(item, quantidade, precoUnitario)}
                    aoRemover={() => setARemover(item)}
                  />
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="titulo-produtos" className="rounded-lg border border-borda bg-cartao">
            <h2 id="titulo-produtos" className="border-b border-borda px-5 py-4 text-lg font-semibold">Produtos</h2>
            <PainelProdutos catalogo={produtos}>
              <ProdutosDisponiveis produtos={produtos.produtos} ocupado={adicionando} aoAdicionar={adicionar} />
            </PainelProdutos>
          </section>

          {/* aria-live faz o leitor de tela anunciar o novo total a cada mudança. */}
          <div
            aria-live="polite"
            aria-atomic="true"
            className={`sticky bottom-0 flex items-center justify-between border-t px-5 py-4 transition-colors duration-200 motion-reduce:transition-none ${
              grudado ? "border-turquesa bg-destaque text-primaria shadow-[0_-4px_12px_rgba(0,45,77,0.12)]" : "border-borda bg-cartao"
            }`}
          >
            <span className={`text-sm ${grudado ? "text-primaria" : "text-texto-secundario"}`}>Total do pedido</span>
            <span className="text-lg font-semibold tabular-nums">{formatarMoeda(pedido.valorTotal)}</span>
          </div>
          <div ref={sentinela} aria-hidden className="absolute inset-x-0 bottom-0 h-px" />
        </>
      )}

      <ConfirmDialog
        aberto={aRemover !== null}
        titulo="Confirmar remoção"
        mensagem={`Remover ${aRemover?.nomeProduto ?? "o item"} do pedido? O estoque volta para o produto.`}
        rotuloConfirmar="Remover item"
        carregando={ocupado}
        aoConfirmar={confirmarRemocao}
        aoCancelar={() => setARemover(null)}
      />
    </div>
  );
}
