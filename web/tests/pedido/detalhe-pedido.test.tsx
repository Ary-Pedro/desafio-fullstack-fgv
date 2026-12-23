import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TelaDetalhePedido } from "@/components/telas/TelaDetalhePedido";
import { mockFetch, pedidoBase, problema, renderizar, resposta } from "../apoio";

describe("Ver o pedido", () => {
  it("mostra cliente, CNPJ mascarado, data, itens e total", async () => {
    mockFetch(() => resposta(pedidoBase()));
    renderizar(<TelaDetalhePedido codPedido={7} />);

    expect(await screen.findByText("Ana Ltda")).toBeInTheDocument();
    expect(screen.getByText("11.222.333/0001-81")).toBeInTheDocument();
    expect(screen.getByText("05/05/2026")).toBeInTheDocument();

    const tabela = within(screen.getByRole("table"));
    expect(tabela.getByRole("cell", { name: "Monitor" })).toBeInTheDocument();
    expect(tabela.getByRole("cell", { name: "2" })).toBeInTheDocument();
    expect(tabela.getByRole("cell", { name: /R\$\s1\.250,00/ })).toBeInTheDocument();
    expect(tabela.getByRole("cell", { name: /R\$\s2\.500,00/ })).toBeInTheDocument();
    expect(screen.getByText(/Total do pedido/).nextElementSibling).toHaveTextContent(/R\$\s2\.500,00/);
  });

  it("pedido sem itens mostra o aviso na tabela", async () => {
    mockFetch(() => resposta(pedidoBase({ itens: [], valorTotal: 0 })));
    renderizar(<TelaDetalhePedido codPedido={7} />);
    expect(await screen.findByText("Nenhum item neste pedido.")).toBeInTheDocument();
  });

  it("pedido inexistente mostra o erro e o caminho de volta", async () => {
    mockFetch(() => problema(404, "Pedido não encontrado."));
    renderizar(<TelaDetalhePedido codPedido={99} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Pedido não encontrado.");
    expect(screen.getByRole("link", { name: "Voltar para pedidos" })).toHaveAttribute("href", "/");
  });

  it("o atalho leva à tela de edição do mesmo pedido", async () => {
    mockFetch(() => resposta(pedidoBase()));
    renderizar(<TelaDetalhePedido codPedido={7} />);
    expect(await screen.findByRole("link", { name: "Editar pedido" })).toHaveAttribute("href", "/pedidos/7/editar");
  });

  it("API fora do ar mostra o erro na tela", async () => {
    mockFetch(() => {
      throw new TypeError("Failed to fetch");
    });
    renderizar(<TelaDetalhePedido codPedido={7} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível falar com a API.");
  });
});
