"use client";

import { useState, type FormEvent } from "react";
import { PainelProdutos } from "@/components/produtos/PainelProdutos";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { useProdutos } from "@/hooks/useProdutos";
import { useToast } from "@/hooks/useToast";
import { api, mensagemDeErro } from "@/lib/api";
import { formatarQuantidade, mascaraQuantidade, paraQuantidade, TETO_QUANTIDADE } from "@/lib/masks";
import type { Produto } from "@/lib/types";

function LinhaEstoque({ produto, aoEntrar }: { produto: Produto; aoEntrar: () => void }) {
  const [quantidade, setQuantidade] = useState("");
  const [enviando, setEnviando] = useState(false);
  const { avisarSucesso, avisarErro } = useToast();

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    const unidades = paraQuantidade(quantidade);
    if (enviando || !unidades) return;
    setEnviando(true);
    try {
      await api.darEntrada(produto.codProduto, unidades);
      avisarSucesso(`Entrada registrada em ${produto.nome}.`);
      setQuantidade("");
      aoEntrar();
    } catch (falha) {
      avisarErro(mensagemDeErro(falha));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <li>
      <form onSubmit={enviar} className="flex flex-wrap items-start gap-2 px-5 py-4">
        <div className="basis-full sm:basis-0 grow min-w-40 sm:mt-6">
          <p className="text-sm font-medium text-texto">{produto.nome}</p>
          <p className="text-sm tabular-nums text-texto-secundario">
            {produto.estoque === 0 ? "Sem estoque" : `${formatarQuantidade(produto.estoque)} em estoque`}
          </p>
        </div>
        <Input
          label="Unidades"
          aria-label={`Unidades a dar entrada em ${produto.nome}`}
          inputMode="numeric"
          value={quantidade}
          onChange={(e) => setQuantidade(mascaraQuantidade(e.target.value, TETO_QUANTIDADE))}
          className="w-28 text-right"
        />
        <Button type="submit" variante="secondary" carregando={enviando} aria-disabled={!quantidade || undefined} className="mt-6 aria-disabled:opacity-50">
          Dar entrada
        </Button>
      </form>
    </li>
  );
}

// Repõe o estoque de um produto já cadastrado. Aqui ele só aumenta, porque quem baixa o estoque são os pedidos.
export function EntradaEstoque({ catalogo }: { catalogo: ReturnType<typeof useProdutos> }) {
  return (
    <section aria-labelledby="titulo-estoque" className="rounded-lg border border-borda bg-cartao">
      <h2 id="titulo-estoque" className="border-b border-borda px-5 py-4 text-lg font-semibold">Entrada de estoque</h2>
      <PainelProdutos catalogo={catalogo}>
        <ul className="divide-y divide-borda">
          {catalogo.produtos.map((produto) => (
            <LinhaEstoque key={produto.codProduto} produto={produto} aoEntrar={catalogo.recarregar} />
          ))}
        </ul>
      </PainelProdutos>
    </section>
  );
}
