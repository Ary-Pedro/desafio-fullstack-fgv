"use client";

import { useRef, useState } from "react";
import { usePedido } from "@/hooks/usePedido";
import { useProdutos } from "@/hooks/useProdutos";
import { useToast } from "@/hooks/useToast";
import { api, mensagemDeErro } from "@/lib/api";
import type { Item, Pedido, Produto } from "@/lib/types";

// Cada mudança é salva na hora. A API devolve o pedido com total e estoque atualizados, e a tela só mostra.
export function useEdicaoPedido(codPedido: number) {
  const { pedido, setPedido, carregando, erro } = usePedido(codPedido);
  const produtos = useProdutos();
  const { avisarSucesso, avisarErro } = useToast();
  const fila = useRef<Promise<unknown>>(Promise.resolve());
  const [pendentes, setPendentes] = useState(0);
  const [adicionando, setAdicionando] = useState(false);

  // Salva uma mudança por vez, na ordem em que foram feitas.
  // Assim nenhuma se perde, e a tela termina com a resposta mais recente.
  function operar(acao: () => Promise<Pedido>, mensagem: string): Promise<boolean> {
    setPendentes((n) => n + 1);
    const vez = fila.current.then(() => executar(acao, mensagem));
    fila.current = vez;
    return vez;
  }

  async function executar(acao: () => Promise<Pedido>, mensagem: string): Promise<boolean> {
    try {
      setPedido(await acao());
      avisarSucesso(mensagem);
      return true;
    } catch (falha) {
      avisarErro(mensagemDeErro(falha));
      // Busca o pedido de novo, porque o estoque na tela pode estar desatualizado.
      // Se isso também falhar, mantém o que já aparece.
      await api.obterPedido(codPedido).then(setPedido, () => {});
      return false;
    } finally {
      // Dando certo ou não, o estoque dos produtos pode ter mudado.
      produtos.recarregar();
      setPendentes((n) => n - 1);
    }
  }

  async function adicionar(produto: Produto, quantidade: number) {
    if (adicionando) return false; // ignora o clique duplo
    setAdicionando(true);
    const incluiu = await operar(() => api.adicionarItem(codPedido, produto.codProduto, quantidade), `${produto.nome} incluído no pedido.`);
    setAdicionando(false);
    return incluiu;
  }

  const alterar = (item: Item, quantidade: number, precoUnitario: number) =>
    operar(() => api.alterarItem(codPedido, item.codProduto, quantidade, precoUnitario), `${item.nomeProduto} atualizado.`);

  const remover = (item: Item) => operar(() => api.removerItem(codPedido, item.codProduto), "Item removido.");

  return { pedido, carregando, erro, produtos, ocupado: pendentes > 0, adicionando, adicionar, alterar, remover };
}
