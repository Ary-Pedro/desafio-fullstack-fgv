"use client";

import { useRef, useState, type FocusEvent } from "react";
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

// Sem remontar a linha ao salvar (o foco fica no botão); o estado local volta aos valores do item quando eles mudam.
export function LinhaItem({ item, ocupado, aoSalvar, aoRemover }: Props) {
  // O que já está no item mais o que resta no estoque.
  const maximo = item.quantidade + item.estoque;
  const salvo = formatarQuantidade(item.quantidade);
  const precoInicial = mascaraMoeda(String(Math.round(item.precoUnitario * 100)));
  const [quantidade, setQuantidade] = useState(salvo);
  const [preco, setPreco] = useState(precoInicial);
  const [visto, setVisto] = useState({ quantidade: item.quantidade, precoUnitario: item.precoUnitario });
  if (visto.quantidade !== item.quantidade || visto.precoUnitario !== item.precoUnitario) {
    setVisto({ quantidade: item.quantidade, precoUnitario: item.precoUnitario });
    setQuantidade(salvo);
    setPreco(precoInicial);
  }
  const [erro, setErro] = useState<{ campo: string; mensagem: string } | null>(null);
  const alterado = quantidade !== salvo || preco !== precoInicial;
  const enviando = useRef(false);

  // Chamado no Enter, no blur e no "Salvar": a trava por ref evita envio duplo.
  async function salvar() {
    if (ocupado || enviando.current) return;
    // Vazio ou 0 volta ao valor salvo; acima do disponível trava no máximo.
    const qtd = mascaraQuantidade(quantidade, maximo) || salvo;
    setQuantidade(qtd);
    if (qtd === salvo && preco === precoInicial) return;
    const dados = itemSchema.safeParse({ codProduto: item.codProduto, quantidade: String(paraQuantidade(qtd)), precoUnitario: preco });
    if (!dados.success) {
      const falha = dados.error.issues[0];
      setErro({ campo: String(falha.path[0]), mensagem: falha.message });
      return;
    }
    setErro(null);
    enviando.current = true;
    try {
      // Falha (ex.: 409 sem estoque) devolve o campo ao valor salvo.
      if (!(await aoSalvar(dados.data.quantidade, dados.data.precoUnitario))) {
        setQuantidade(salvo);
        setPreco(precoInicial);
      }
    } finally {
      enviando.current = false;
    }
  }

  // Foco indo para "Remover" não salva (o campo é zerado ao clicar nele).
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
          aria-disabled={ocupado || undefined}
          erro={erro?.campo === "quantidade" ? erro.mensagem : undefined}
          dica={dicaQuantidade(quantidade, maximo)}
          onChange={(e) => setQuantidade(mascaraQuantidade(e.target.value, maximo))}
          onBlur={aoSair}
          className="w-28 text-right"
        />
        <Input
          label="Preço unitário"
          aria-label={`Preço unitário de ${item.nomeProduto}`}
          inputMode="decimal"
          value={preco}
          aria-disabled={ocupado || undefined}
          erro={erro?.campo === "precoUnitario" ? erro.mensagem : undefined}
          onChange={(e) => setPreco(mascaraMoeda(e.target.value))}
          onBlur={aoSair}
          className="w-36 text-right"
        />
        <Button
          type="submit"
          variante="secondary"
          aria-disabled={!alterado || ocupado || undefined}
          className="mt-6 !border-[#C5DDF0] !text-[#3576AE] hover:!border-[#3576AE]/60 hover:!bg-[#F3F8FC]"
        >
          Salvar
        </Button>
        <Button
          type="button"
          variante="secondary"
          aria-disabled={ocupado || undefined}
          aria-label={`Remover ${item.nomeProduto}`}
          data-remover=""
          className="mt-6 !border-[#F6D5D5] !text-[#C24A4A] hover:!border-[#C24A4A]/60 hover:!bg-[#FDF5F5] aria-disabled:opacity-50"
          // Mantém o foco no campo: o mousedown não dispara blur, então nada é salvo antes de remover.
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
