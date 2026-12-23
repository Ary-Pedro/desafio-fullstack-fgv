import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { TelaEditarPedido } from "@/components/telas/TelaEditarPedido";
import { adiado, chamadas, mockFetch, pedidoBase, problema, renderizar, resposta, rotasEdicao } from "../apoio";

const itensDoPedido = () => within(screen.getByRole("region", { name: "Itens" }));
const botaoRemoverItem = () => screen.getByRole("button", { name: "Remover Monitor" });
const dialogo = () => screen.getByRole("dialog", { name: "Confirmar remoção" });
const semItens = () => pedidoBase({ itens: [], valorTotal: 0 });

const rotasRemocao = (acao: () => Response | Promise<Response>) =>
  mockFetch(rotasEdicao((_url, init) => (init.method === "DELETE" ? acao() : resposta(pedidoBase()))));

describe("Remover item", () => {
  it("Remover pede confirmação e não apaga nada antes", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = rotasRemocao(() => resposta(semItens()));
    renderizar(<TelaEditarPedido codPedido={7} />);
    await screen.findByRole("button", { name: "Remover Monitor" });

    await usuario.click(botaoRemoverItem());

    expect(within(dialogo()).getByText("Remover Monitor do pedido? O estoque volta para o produto.")).toBeInTheDocument();
    expect(chamadas(fetchFalso, "DELETE")).toHaveLength(0);
  });

  it("Cancelar na confirmação mantém o item", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = rotasRemocao(() => resposta(semItens()));
    renderizar(<TelaEditarPedido codPedido={7} />);
    await screen.findByRole("button", { name: "Remover Monitor" });

    await usuario.click(botaoRemoverItem());
    await usuario.click(within(dialogo()).getByRole("button", { name: "Cancelar" }));

    expect(chamadas(fetchFalso, "DELETE")).toHaveLength(0);
    expect(itensDoPedido().getByRole("textbox", { name: "Quantidade de Monitor" })).toBeInTheDocument();
  });

  it("confirmar remove o item, avisa, atualiza o total e devolve o foco ao título da lista", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = rotasRemocao(() => resposta(semItens()));
    renderizar(<TelaEditarPedido codPedido={7} />);
    await screen.findByRole("button", { name: "Remover Monitor" });

    await usuario.click(botaoRemoverItem());
    await usuario.click(screen.getByRole("button", { name: "Remover item" }));

    expect(await screen.findByText("Item removido.")).toBeInTheDocument();
    expect(chamadas(fetchFalso, "DELETE", "/api/pedidos/7/itens/10")).toHaveLength(1);
    expect(await screen.findByText("Nenhum item. Escolha um produto abaixo para incluir.")).toBeInTheDocument();
    expect(itensDoPedido().queryByRole("textbox", { name: "Quantidade de Monitor" })).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("heading", { name: "Itens" })).toHaveFocus());
  });

  it("falha na remoção mostra o erro e mantém o item na lista", async () => {
    const usuario = userEvent.setup();
    rotasRemocao(() => problema(500, "Falha ao remover."));
    renderizar(<TelaEditarPedido codPedido={7} />);
    await screen.findByRole("button", { name: "Remover Monitor" });

    await usuario.click(botaoRemoverItem());
    await usuario.click(screen.getByRole("button", { name: "Remover item" }));

    expect(await screen.findByText("Falha ao remover.")).toBeInTheDocument();
    expect(itensDoPedido().getByRole("textbox", { name: "Quantidade de Monitor" })).toBeInTheDocument();
  });

  it("API fora do ar na remoção avisa e mantém o item", async () => {
    const usuario = userEvent.setup();
    rotasRemocao(() => {
      throw new TypeError("Failed to fetch");
    });
    renderizar(<TelaEditarPedido codPedido={7} />);
    await screen.findByRole("button", { name: "Remover Monitor" });

    await usuario.click(botaoRemoverItem());
    await usuario.click(screen.getByRole("button", { name: "Remover item" }));

    expect(await screen.findByText("Não foi possível falar com a API.")).toBeInTheDocument();
    expect(itensDoPedido().getByRole("textbox", { name: "Quantidade de Monitor" })).toBeInTheDocument();
  });

  it("clique duplo em Remover item envia uma remoção só", async () => {
    const usuario = userEvent.setup();
    const espera = adiado();
    const fetchFalso = rotasRemocao(() => espera.promessa);
    renderizar(<TelaEditarPedido codPedido={7} />);
    await screen.findByRole("button", { name: "Remover Monitor" });

    await usuario.click(botaoRemoverItem());
    const confirmar = screen.getByRole("button", { name: "Remover item" });
    await usuario.dblClick(confirmar);
    await waitFor(() => expect(chamadas(fetchFalso, "DELETE")).not.toHaveLength(0));
    espera.resolver(resposta(semItens()));

    expect(await screen.findByText("Item removido.")).toBeInTheDocument();
    expect(chamadas(fetchFalso, "DELETE")).toHaveLength(1);
  });
});
