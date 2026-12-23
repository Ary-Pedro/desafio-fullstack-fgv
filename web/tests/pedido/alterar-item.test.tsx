import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { TelaEditarPedido } from "@/components/telas/TelaEditarPedido";
import { adiado, chamadas, corpoDa, mockFetch, pedidoBase, problema, renderizar, resposta, rotasEdicao } from "../apoio";

const itens = () => within(screen.getByRole("region", { name: "Itens" }));
const linhaDoItem = () => itens().getByRole("textbox", { name: "Quantidade de Monitor" }).closest("form") as HTMLElement;
const quantidade = () => itens().getByRole("textbox", { name: "Quantidade de Monitor" });
const precoField = () => itens().getByRole("textbox", { name: "Preço unitário de Monitor" });
const salvar = () => within(linhaDoItem()).getByRole("button", { name: "Salvar" });

const ehPut = (init: RequestInit) => init.method === "PUT";

describe("Alterar item", () => {
  it("alterar a quantidade e apertar Enter envia o PUT e avisa", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = mockFetch(rotasEdicao((_url, init) => (ehPut(init) ? resposta(pedidoBase({ valorTotal: 5000, itens: [{ codProduto: 10, nomeProduto: "Monitor", quantidade: 4, precoUnitario: 1250, subtotal: 5000, estoque: 1 }] })) : resposta(pedidoBase()))));
    renderizar(<TelaEditarPedido codPedido={7} />);
    await screen.findByRole("region", { name: "Itens" });

    await usuario.clear(quantidade());
    await usuario.type(quantidade(), "4{Enter}");

    expect(await screen.findByText("Monitor atualizado.")).toBeInTheDocument();
    expect(corpoDa(chamadas(fetchFalso, "PUT")[0])).toEqual({ quantidade: 4, precoUnitario: 1250 });
    expect(await screen.findByText("Total do pedido")).toBeInTheDocument();
    expect(screen.getByText("Total do pedido").nextElementSibling).toHaveTextContent(/R\$\s5\.000,00/);
  });

  it("sem alteração, Salvar não envia nada", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = mockFetch(rotasEdicao());
    renderizar(<TelaEditarPedido codPedido={7} />);
    await screen.findByRole("region", { name: "Itens" });

    await usuario.click(salvar());

    expect(chamadas(fetchFalso, "PUT")).toHaveLength(0);
  });

  it("quantidade acima do estoque (quantidade + estoque restante) trava no máximo", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = mockFetch(rotasEdicao((_url, init) => (ehPut(init) ? resposta(pedidoBase()) : resposta(pedidoBase()))));
    renderizar(<TelaEditarPedido codPedido={7} />);
    await screen.findByRole("region", { name: "Itens" });

    await usuario.clear(quantidade());
    await usuario.type(quantidade(), "9");
    expect(quantidade()).toHaveValue("5");
    expect(screen.getByText("Máx. 5")).toBeInTheDocument();

    await usuario.click(salvar());
    await waitFor(() => expect(chamadas(fetchFalso, "PUT")).toHaveLength(1));
    expect(corpoDa(chamadas(fetchFalso, "PUT")[0]).quantidade).toBe(5);
  });

  it("alterar o preço envia o novo preço unitário", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = mockFetch(rotasEdicao((_url, init) => (ehPut(init) ? resposta(pedidoBase({ itens: [{ codProduto: 10, nomeProduto: "Monitor", quantidade: 2, precoUnitario: 1300, subtotal: 2600, estoque: 3 }], valorTotal: 2600 })) : resposta(pedidoBase()))));
    renderizar(<TelaEditarPedido codPedido={7} />);
    await screen.findByRole("region", { name: "Itens" });

    await usuario.clear(precoField());
    await usuario.type(precoField(), "130000");
    await usuario.click(salvar());

    expect(await screen.findByText("Monitor atualizado.")).toBeInTheDocument();
    expect(corpoDa(chamadas(fetchFalso, "PUT")[0])).toEqual({ quantidade: 2, precoUnitario: 1300 });
  });

  it("preço zero mostra o erro e não envia", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = mockFetch(rotasEdicao());
    renderizar(<TelaEditarPedido codPedido={7} />);
    await screen.findByRole("region", { name: "Itens" });

    await usuario.clear(precoField());
    await usuario.type(precoField(), "0");
    await usuario.click(salvar());

    expect(await screen.findByText("Preço deve ser no mínimo R$ 0,01.")).toBeInTheDocument();
    expect(chamadas(fetchFalso, "PUT")).toHaveLength(0);
  });

  it("quantidade apagada volta ao valor salvo ao sair do campo e não envia", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = mockFetch(rotasEdicao());
    renderizar(<TelaEditarPedido codPedido={7} />);
    await screen.findByRole("region", { name: "Itens" });

    await usuario.clear(quantidade());
    await usuario.tab();

    expect(quantidade()).toHaveValue("2");
    expect(chamadas(fetchFalso, "PUT")).toHaveLength(0);
  });

  it("recusa da API (sem estoque) mostra o aviso e devolve o campo ao valor salvo", async () => {
    const usuario = userEvent.setup();
    mockFetch(rotasEdicao((_url, init) => (ehPut(init) ? problema(409, "Estoque insuficiente.") : resposta(pedidoBase()))));
    renderizar(<TelaEditarPedido codPedido={7} />);
    await screen.findByRole("region", { name: "Itens" });

    await usuario.clear(quantidade());
    await usuario.type(quantidade(), "4{Enter}");

    expect(await screen.findByText("Estoque insuficiente.")).toBeInTheDocument();
    expect(quantidade()).toHaveValue("2");
  });

  it("clique duplo em Salvar envia uma vez", async () => {
    const usuario = userEvent.setup();
    const espera = adiado();
    const fetchFalso = mockFetch(rotasEdicao((_url, init) => (ehPut(init) ? espera.promessa : resposta(pedidoBase()))));
    renderizar(<TelaEditarPedido codPedido={7} />);
    await screen.findByRole("region", { name: "Itens" });

    await usuario.clear(quantidade());
    await usuario.type(quantidade(), "4");
    await usuario.dblClick(salvar());
    await waitFor(() => expect(chamadas(fetchFalso, "PUT")).not.toHaveLength(0));
    espera.resolver(resposta(pedidoBase()));

    expect(await screen.findByText("Monitor atualizado.")).toBeInTheDocument();
    expect(chamadas(fetchFalso, "PUT")).toHaveLength(1);
  });
});
