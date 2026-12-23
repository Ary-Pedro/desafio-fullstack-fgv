import { CartaoCadastro } from "@/components/cadastro/CartaoCadastro";
import { FormProduto } from "@/components/cadastro/FormProduto";

export function TelaNovoProduto() {
  return (
    <CartaoCadastro
      titulo="Novo produto"
      descricao="Nome, preço e estoque inicial. Depois ele já pode entrar em pedidos."
      ilustracao="/ilustracoes/produtos.svg"
    >
      <FormProduto />
    </CartaoCadastro>
  );
}
