"use client";

import { CartaoCadastro } from "@/components/cadastro/CartaoCadastro";
import { FormProduto } from "@/components/cadastro/FormProduto";
import { EntradaEstoque } from "@/components/produtos/EntradaEstoque";
import { useProdutos } from "@/hooks/useProdutos";

// O cadastro e a entrada de estoque usam a mesma lista de produtos. Assim, o produto novo já aparece embaixo.
export function TelaNovoProduto({ busca }: { busca?: string }) {
  const catalogo = useProdutos(busca);
  return (
    <div className="flex flex-col gap-6">
      <CartaoCadastro
        titulo="Novo produto"
        descricao="Nome, preço e estoque inicial. Depois ele já pode entrar em pedidos."
        ilustracao="/ilustracoes/produtos.svg"
      >
        <FormProduto aoCadastrar={catalogo.recarregar} />
      </CartaoCadastro>
      <EntradaEstoque catalogo={catalogo} />
    </div>
  );
}
