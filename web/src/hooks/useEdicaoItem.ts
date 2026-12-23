"use client";

import { useState } from "react";
import { formatarQuantidade, mascaraMoeda, mascaraQuantidade, paraQuantidade } from "@/lib/mascaras";
import { itemSchema } from "@/lib/schemas";
import type { Item } from "@/lib/types";

type Erros = { quantidade?: string; precoUnitario?: string };

const NAO_SALVO = "Não foi salvo.";
const semNaoSalvo = (mensagem?: string) => (mensagem === NAO_SALVO ? undefined : mensagem);

// Guarda o que a pessoa digita em um item e combina com as respostas da API, que podem chegar enquanto ela digita.
export function useEdicaoItem(item: Item, aoSalvar: (quantidade: number, precoUnitario: number) => Promise<boolean>) {
  // Máximo que se pode pedir: o que já está neste item mais o que resta no estoque.
  const maximo = item.quantidade + item.estoque;
  const salvo = formatarQuantidade(item.quantidade);
  const precoSalvo = mascaraMoeda(String(Math.round(item.precoUnitario * 100)));
  const [quantidade, setQuantidade] = useState(salvo);
  const [preco, setPreco] = useState(precoSalvo);
  // Valores já salvos ou enviados para a API. Se o campo está diferente, há mudança que ainda não foi enviada.
  const [enviado, setEnviado] = useState({ quantidade: salvo, preco: precoSalvo });
  const [envios, setEnvios] = useState(0);
  const [visto, setVisto] = useState<Item | null>(item);
  const [erros, setErros] = useState<Erros>({});
  // Quando chega a última resposta da API, mostra os valores que ela devolveu.
  // Se a pessoa voltou a editar um campo nesse meio-tempo, ele não é trocado.
  if (visto !== item && envios === 0) {
    setVisto(item);
    setEnviado({ quantidade: salvo, preco: precoSalvo });
    if (quantidade === enviado.quantidade) setQuantidade(salvo);
    if (preco === enviado.preco) setPreco(precoSalvo);
  }

  // Chamado no Enter, ao sair do campo e no botão Salvar. Só envia se algo mudou desde o último envio.
  async function salvar() {
    // Campo vazio ou com 0 volta ao último valor enviado. Acima do estoque, fica no máximo disponível.
    const qtd = mascaraQuantidade(quantidade, maximo) || enviado.quantidade;
    setQuantidade(qtd);
    const mudouQuantidade = qtd !== enviado.quantidade;
    const mudouPreco = preco !== enviado.preco;
    if (!mudouQuantidade && !mudouPreco) return;
    const dados = itemSchema.safeParse({ codProduto: item.codProduto, quantidade: String(paraQuantidade(qtd)), precoUnitario: preco });
    if (!dados.success) {
      const falha = dados.error.issues[0];
      setErros({ [String(falha.path[0])]: falha.message });
      return;
    }
    setErros({});
    setEnviado({ quantidade: qtd, preco });
    setEnvios((n) => n + 1);
    // O aviso com o motivo do erro some quando chega outro aviso. Por isso, os campos também mostram que não foram salvos.
    const gravou = await aoSalvar(dados.data.quantidade, dados.data.precoUnitario);
    setErros((atuais) =>
      gravou
        ? { quantidade: semNaoSalvo(atuais.quantidade), precoUnitario: semNaoSalvo(atuais.precoUnitario) }
        : { ...atuais, ...(mudouQuantidade && { quantidade: NAO_SALVO }), ...(mudouPreco && { precoUnitario: NAO_SALVO }) },
    );
    setEnvios((n) => n - 1);
    setVisto(null);
  }

  return {
    quantidade,
    preco,
    erros,
    maximo,
    alterado: quantidade !== enviado.quantidade || preco !== enviado.preco,
    mudarQuantidade: (texto: string) => {
      setErros({});
      setQuantidade(mascaraQuantidade(texto, maximo));
    },
    mudarPreco: (texto: string) => {
      setErros({});
      setPreco(mascaraMoeda(texto));
    },
    desfazer: () => {
      setQuantidade(salvo);
      setPreco(precoSalvo);
      setErros({});
    },
    salvar,
  };
}
