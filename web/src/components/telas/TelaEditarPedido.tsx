"use client";

import { useEffect, useRef, useState } from "react";
import { LinhaItem } from "@/components/pedido/LinhaItem";
import { ProdutosDisponiveis } from "@/components/pedido/ProdutosDisponiveis";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Estado } from "@/components/ui/Estado";
import { TopoPedido } from "@/components/pedido/TopoPedido";
import { useProdutos } from "@/hooks/useProdutos";
import { usePedido } from "@/hooks/usePedido";
import { useToast } from "@/hooks/useToast";
import { api, mensagemDeErro } from "@/lib/api";
import { formatarMoeda } from "@/lib/masks";
import type { Item, Pedido, Produto } from "@/lib/types";

export function TelaEditarPedido({ codPedido }: { codPedido: number }) {
  const { pedido, setPedido, carregando, erro } = usePedido(codPedido);
  const produtos = useProdutos();
  const { avisarSucesso, avisarErro } = useToast();
  const trava = useRef(false);
  const [ocupado, setOcupado] = useState(false);
  const [aRemover, setARemover] = useState<Item | null>(null);
  const [grudado, setGrudado] = useState(false);
  const sentinela = useRef<HTMLDivElement>(null);
  const temPedido = Boolean(pedido);

  // Sentinela absoluta logo após a barra: fora do viewport = barra grudada na base.
  useEffect(() => {
    const el = sentinela.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entrada]) => setGrudado(!entrada.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, [temPedido]);

  // A trava por ref barra clique duplo antes do re-render; o estado só desabilita os controles.
  async function operar(acao: () => Promise<Pedido>, mensagem: string): Promise<boolean> {
    if (trava.current) return false;
    trava.current = true;
    setOcupado(true);
    try {
      setPedido(await acao());
      avisarSucesso(mensagem);
      produtos.recarregar();
      return true;
    } catch (falha) {
      avisarErro(mensagemDeErro(falha));
      return false;
    } finally {
      trava.current = false;
      setOcupado(false);
    }
  }

  const adicionar = (produto: Produto, quantidade: number) =>
    operar(() => api.adicionarItem(codPedido, produto.codProduto, quantidade), `${produto.nome} incluído no pedido.`);

  async function remover() {
    if (!aRemover) return;
    await operar(() => api.removerItem(codPedido, aRemover.codProduto), "Item removido.");
    setARemover(null);
    // Sem isso o foco cai no body: a linha some e o diálogo devolve o foco ao botão removido.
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
                    aoSalvar={(quantidade, precoUnitario) =>
                      operar(
                        () => api.alterarItem(codPedido, item.codProduto, quantidade, precoUnitario),
                        `${item.nomeProduto} atualizado.`,
                      )
                    }
                    aoRemover={() => setARemover(item)}
                  />
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="titulo-produtos" className="rounded-lg border border-borda bg-cartao">
            <h2 id="titulo-produtos" className="border-b border-borda px-5 py-4 text-lg font-semibold">Produtos</h2>
            <Estado
              carregando={produtos.carregando && produtos.produtos.length === 0}
              erro={produtos.erro}
              vazio={!produtos.carregando && !produtos.erro && produtos.produtos.length === 0}
              mensagemVazia="Nenhum produto cadastrado."
            />
            {produtos.produtos.length > 0 && (
              <ProdutosDisponiveis produtos={produtos.produtos} ocupado={ocupado} aoAdicionar={adicionar} />
            )}
          </section>

          <div
            className={`sticky bottom-0 flex items-center justify-between border-t px-5 py-4 transition-colors duration-200 motion-reduce:transition-none ${
              grudado ? "border-turquesa bg-[#E8F0F8] text-primaria shadow-[0_-4px_12px_rgba(0,45,77,0.12)]" : "border-borda bg-cartao"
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
        aoConfirmar={remover}
        aoCancelar={() => setARemover(null)}
      />
    </div>
  );
}
