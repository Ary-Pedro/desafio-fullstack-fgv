import { CartaoCadastro } from "@/components/cadastro/CartaoCadastro";
import { FormCliente } from "@/components/cadastro/FormCliente";

export function TelaNovoCliente() {
  return (
    <CartaoCadastro
      titulo="Novo cliente"
      descricao="Cada empresa é identificada pelo CNPJ, que não pode se repetir."
      ilustracao="/ilustracoes/clientes.svg"
      imagemADireita
    >
      <FormCliente />
    </CartaoCadastro>
  );
}
