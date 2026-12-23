"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { dicaQuantidade, formatarMoeda, formatarQuantidade, mascaraQuantidade, paraQuantidade } from "@/lib/masks";
import type { Produto } from "@/lib/types";

type Props = {
  produtos: Produto[];
  ocupado: boolean;
  aoAdicionar: (produto: Produto, quantidade: number) => Promise<boolean>;
};

type LinhaProps = Omit<Props, "produtos"> & { produto: Produto };

function LinhaProduto({ produto, ocupado, aoAdicionar }: LinhaProps) {
  const [quantidade, setQuantidade] = useState("1");
  const semEstoque = produto.estoque === 0;

  // Campo vazio ou com 0 volta a 1, e nada é enviado. Acima do estoque, envia o máximo disponível.
  async function adicionar(evento: FormEvent) {
    evento.preventDefault();
    if (semEstoque) return;
    const valor = mascaraQuantidade(quantidade, produto.estoque);
    if (!valor) {
      setQuantidade("1");
      return;
    }
    setQuantidade(valor);
    if (await aoAdicionar(produto, paraQuantidade(valor))) setQuantidade("1");
  }

  return (
    <li>
      <form onSubmit={adicionar} className="flex flex-wrap items-start gap-2 px-5 py-4">
        <div className="basis-full sm:basis-0 grow min-w-40 sm:mt-6">
          <p className="text-sm font-medium text-texto">{produto.nome}</p>
          <p className="text-sm text-texto-secundario tabular-nums">{formatarMoeda(produto.preco)}</p>
          <p className="whitespace-nowrap text-sm tabular-nums text-texto-secundario">
            {semEstoque ? "Sem estoque" : `${formatarQuantidade(produto.estoque)} em estoque`}
          </p>
          {semEstoque && (
            <Link href={`/produtos/novo?busca=${encodeURIComponent(produto.nome)}`} className="text-sm text-link underline">
              Dar entrada de {produto.nome}
            </Link>
          )}
        </div>
        <Input
          label="Quantidade"
          aria-label={`Quantidade de ${produto.nome}`}
          inputMode="numeric"
          value={quantidade}
          // Usa readOnly em vez de disabled, para o campo não perder o foco quando o estoque acaba.
          readOnly={semEstoque}
          aria-disabled={semEstoque || ocupado || undefined}
          dica={dicaQuantidade(quantidade, produto.estoque)}
          onChange={(e) => setQuantidade(mascaraQuantidade(e.target.value, produto.estoque))}
          onBlur={() => setQuantidade((q) => q || "1")}
          className={`w-24 text-right ${semEstoque ? "opacity-50" : ""}`}
        />
        <Button
          type="submit"
          variante="secondary"
          aria-disabled={semEstoque || ocupado || undefined}
          className="mt-6 aria-disabled:opacity-50"
          // Clicar não tira o foco do campo. Sem isso, um campo vazio viraria 1 antes do envio e incluiria uma unidade sem querer.
          onMouseDown={(e) => e.preventDefault()}
        >
          Adicionar
        </Button>
      </form>
    </li>
  );
}

export function ProdutosDisponiveis({ produtos, ocupado, aoAdicionar }: Props) {
  return (
    <ul className="divide-y divide-borda">
      {produtos.map((produto) => (
        <LinhaProduto key={produto.codProduto} produto={produto} ocupado={ocupado} aoAdicionar={aoAdicionar} />
      ))}
    </ul>
  );
}
