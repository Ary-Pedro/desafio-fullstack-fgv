"use client";

import type { FocusEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useEdicaoItem } from "@/hooks/useEdicaoItem";
import { dicaQuantidade, formatarMoeda } from "@/lib/mascaras";
import type { Item } from "@/lib/types";

type Props = {
  item: Item;
  ocupado: boolean;
  aoSalvar: (quantidade: number, precoUnitario: number) => Promise<boolean>;
  aoRemover: () => void;
};

// Ao salvar, a linha continua a mesma na tela. Assim, quem usa o teclado não perde o lugar.
export function LinhaItem({ item, ocupado, aoSalvar, aoRemover }: Props) {
  const { quantidade, preco, erros, maximo, alterado, mudarQuantidade, mudarPreco, desfazer, salvar } = useEdicaoItem(item, aoSalvar);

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
          erro={erros.quantidade}
          dica={dicaQuantidade(quantidade, maximo)}
          onChange={(e) => mudarQuantidade(e.target.value)}
          onBlur={aoSair}
          className="w-28 text-right"
        />
        <Input
          label="Preço unitário"
          aria-label={`Preço unitário de ${item.nomeProduto}`}
          inputMode="decimal"
          value={preco}
          erro={erros.precoUnitario}
          onChange={(e) => mudarPreco(e.target.value)}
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
          className="mt-6"
          // Clicar em Remover não tira o foco do campo. Sem isso, o que foi digitado poderia ser salvo antes de remover.
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (ocupado) return;
            desfazer();
            aoRemover();
          }}
        >
          Remover
        </Button>
      </form>
    </li>
  );
}
