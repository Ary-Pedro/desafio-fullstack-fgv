"use client";

import { useState, type FocusEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { dicaQuantidade, formatarMoeda, formatarQuantidade, mascaraMoeda, mascaraQuantidade, paraQuantidade } from "@/lib/masks";
import { itemSchema } from "@/lib/schemas";
import type { Item } from "@/lib/types";

type Props = {
  item: Item;
  ocupado: boolean;
  aoSalvar: (quantidade: number, precoUnitario: number) => Promise<boolean>;
  aoRemover: () => void;
};

const NAO_SALVO = "Não foi salvo.";

// Ao salvar, a linha continua a mesma na tela. Assim, quem usa o teclado não perde o lugar.
export function LinhaItem({ item, ocupado, aoSalvar, aoRemover }: Props) {
  // Máximo que se pode pedir: o que já está neste item mais o que resta no estoque.
  const maximo = item.quantidade + item.estoque;
  const salvo = formatarQuantidade(item.quantidade);
  const precoInicial = mascaraMoeda(String(Math.round(item.precoUnitario * 100)));
  const [quantidade, setQuantidade] = useState(salvo);
  const [preco, setPreco] = useState(precoInicial);
  // Valores já salvos ou enviados para a API. Se o campo está diferente, há mudança que ainda não foi enviada.
  const [enviado, setEnviado] = useState({ quantidade: salvo, preco: precoInicial });
  const [envios, setEnvios] = useState(0);
  const [visto, setVisto] = useState<Item | null>(item);
  // Quando chega a última resposta da API, mostra os valores que ela devolveu.
  // Se a pessoa voltou a editar um campo nesse meio-tempo, ele não é trocado.
  if (visto !== item && envios === 0) {
    setVisto(item);
    setEnviado({ quantidade: salvo, preco: precoInicial });
    if (quantidade === enviado.quantidade) setQuantidade(salvo);
    if (preco === enviado.preco) setPreco(precoInicial);
  }
  const [erro, setErro] = useState<{ campo: string; mensagem: string } | null>(null);
  const alterado = quantidade !== enviado.quantidade || preco !== enviado.preco;

  // Chamado no Enter, ao sair do campo e no botão Salvar. Só envia se algo mudou desde o último envio.
  async function salvar() {
    // Campo vazio ou com 0 volta ao último valor enviado. Acima do estoque, fica no máximo disponível.
    const qtd = mascaraQuantidade(quantidade, maximo) || enviado.quantidade;
    setQuantidade(qtd);
    if (qtd === enviado.quantidade && preco === enviado.preco) return;
    const dados = itemSchema.safeParse({ codProduto: item.codProduto, quantidade: String(paraQuantidade(qtd)), precoUnitario: preco });
    if (!dados.success) {
      const falha = dados.error.issues[0];
      setErro({ campo: String(falha.path[0]), mensagem: falha.message });
      return;
    }
    setErro(null);
    setEnviado({ quantidade: qtd, preco });
    setEnvios((n) => n + 1);
    // O aviso com o motivo do erro some quando chega outro aviso. Por isso, o campo também mostra que não foi salvo.
    const gravou = await aoSalvar(dados.data.quantidade, dados.data.precoUnitario);
    if (!gravou) setErro({ campo: qtd === salvo ? "precoUnitario" : "quantidade", mensagem: NAO_SALVO });
    else setErro((atual) => (atual?.mensagem === NAO_SALVO ? null : atual));
    setEnvios((n) => n - 1);
    setVisto(null);
  }

  // Ao ir do campo para o botão Remover, não salva: a pessoa quer tirar o item, e não alterá-lo.
  const aoSair = (evento: FocusEvent<HTMLInputElement>) => {
    if (evento.relatedTarget instanceof HTMLElement && evento.relatedTarget.hasAttribute("data-remover")) return;
    void salvar();
  };

  return (
    <li>
      <form
        onSubmit={(evento) => {
          evento.preventDefault();
          void salvar();
        }}
        className="flex flex-wrap items-start gap-2 px-5 py-4"
      >
        <div className="basis-full sm:basis-0 grow min-w-40 sm:mt-6">
          <p className="text-sm font-medium text-texto">{item.nomeProduto}</p>
          <p className="text-sm text-texto-secundario tabular-nums">Subtotal {formatarMoeda(item.subtotal)}</p>
        </div>
        <Input
          label="Quantidade"
          aria-label={`Quantidade de ${item.nomeProduto}`}
          inputMode="numeric"
          value={quantidade}
          erro={erro?.campo === "quantidade" ? erro.mensagem : undefined}
          dica={dicaQuantidade(quantidade, maximo)}
          onChange={(e) => {
            setErro(null);
            setQuantidade(mascaraQuantidade(e.target.value, maximo));
          }}
          onBlur={aoSair}
          className="w-28 text-right"
        />
        <Input
          label="Preço unitário"
          aria-label={`Preço unitário de ${item.nomeProduto}`}
          inputMode="decimal"
          value={preco}
          erro={erro?.campo === "precoUnitario" ? erro.mensagem : undefined}
          onChange={(e) => {
            setErro(null);
            setPreco(mascaraMoeda(e.target.value));
          }}
          onBlur={aoSair}
          className="w-36 text-right"
        />
        <Button
          type="submit"
          variante="soft"
          aria-disabled={!alterado || undefined}
          className="mt-6"
        >
          Salvar
        </Button>
        <Button
          type="button"
          variante="danger-soft"
          aria-disabled={ocupado || undefined}
          aria-label={`Remover ${item.nomeProduto}`}
          data-remover=""
          className="mt-6 aria-disabled:opacity-50"
          // Clicar em Remover não tira o foco do campo. Sem isso, o que foi digitado poderia ser salvo antes de remover.
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (ocupado) return;
            setQuantidade(salvo);
            setPreco(precoInicial);
            setErro(null);
            aoRemover();
          }}
        >
          Remover
        </Button>
      </form>
    </li>
  );
}
