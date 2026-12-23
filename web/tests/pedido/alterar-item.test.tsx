import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { TelaEditarPedido } from "@/components/telas/TelaEditarPedido";
import type { Item } from "@/lib/types";
import { adiado, chamadas, corpoDa, mockFetch, pagina, pedidoBase, problema, renderizar, resposta, rotasEdicao } from "../apoio";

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

    expect(await screen.findByText("Preço deve estar entre 0,01 e 9.999.999,99.")).toBeInTheDocument();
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
    await waitFor(() => expect(quantidade()).toHaveValue("2"));
    expect(screen.getByText("Não foi salvo.")).toBeInTheDocument();
  });

  it("recusa de um envio com quantidade e preço marca os dois campos", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = mockFetch(rotasEdicao((_url, init) => (ehPut(init) ? problema(409, "Estoque insuficiente.") : resposta(pedidoBase()))));
    renderizar(<TelaEditarPedido codPedido={7} />);
    await screen.findByRole("region", { name: "Itens" });

    // Com o preço inválido, nada é enviado. Ao corrigir, os dois campos vão no mesmo envio.
    await usuario.clear(precoField());
    await usuario.type(precoField(), "0");
    await usuario.clear(quantidade());
    await usuario.type(quantidade(), "4");
    await usuario.clear(precoField());
    await usuario.type(precoField(), "130000{Enter}");

    expect(await screen.findAllByText("Não foi salvo.")).toHaveLength(2);
    expect(chamadas(fetchFalso, "PUT").map(corpoDa)).toEqual([{ quantidade: 4, precoUnitario: 1300 }]);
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

  const monitor = (quantidade: number, precoUnitario = 1250): Item => ({
    codProduto: 10, nomeProduto: "Monitor", quantidade, precoUnitario, subtotal: quantidade * precoUnitario, estoque: 5 - quantidade,
  });

  it("preço digitado enquanto a quantidade é salva não se perde e é enviado em seguida", async () => {
    const usuario = userEvent.setup();
    const primeiro = adiado();
    const fetchFalso = mockFetch(
      rotasEdicao((_url, init) => {
        const { precoUnitario } = JSON.parse(String(init.body));
        return precoUnitario === 1250 ? primeiro.promessa : resposta(pedidoBase({ itens: [monitor(4, 1300)], valorTotal: 5200 }));
      }),
    );
    renderizar(<TelaEditarPedido codPedido={7} />);
    await screen.findByRole("region", { name: "Itens" });

    await usuario.clear(quantidade());
    await usuario.type(quantidade(), "4");
    await usuario.tab();
    await usuario.clear(precoField());
    await usuario.type(precoField(), "130000");
    await act(async () => primeiro.resolver(resposta(pedidoBase({ itens: [monitor(4)], valorTotal: 5000 }))));
    expect(await screen.findByText("Monitor atualizado.")).toBeInTheDocument();
    expect(precoField()).toHaveValue("1.300,00");

    await usuario.tab();
    await waitFor(() => expect(chamadas(fetchFalso, "PUT").map(corpoDa)).toEqual([
      { quantidade: 4, precoUnitario: 1250 },
      { quantidade: 4, precoUnitario: 1300 },
    ]));
    await waitFor(() => expect(screen.getByText("Total do pedido").nextElementSibling).toHaveTextContent(/R\$\s5\.200,00/));
    expect(precoField()).toHaveValue("1.300,00");
  });

  it("item alterado enquanto outro é salvo entra na fila e também é gravado", async () => {
    const usuario = userEvent.setup();
    const primeiro = adiado();
    const mouse = (qtd: number): Item => ({ codProduto: 12, nomeProduto: "Mouse", quantidade: qtd, precoUnitario: 50, subtotal: qtd * 50, estoque: 9 });
    const fetchFalso = mockFetch((url, init) => {
      if (url.includes("/api/produtos?")) return resposta(pagina([]));
      if (init.method !== "PUT") return resposta(pedidoBase({ itens: [monitor(2), mouse(1)] }));
      return url.endsWith("/10") ? primeiro.promessa : resposta(pedidoBase({ itens: [monitor(4), mouse(3)] }));
    });
    renderizar(<TelaEditarPedido codPedido={7} />);
    await screen.findByRole("region", { name: "Itens" });
    const campoMouse = itens().getByRole("textbox", { name: "Quantidade de Mouse" });

    await usuario.clear(quantidade());
    await usuario.type(quantidade(), "4{Enter}");
    await usuario.clear(campoMouse);
    await usuario.type(campoMouse, "3{Enter}");
    expect(chamadas(fetchFalso, "PUT")).toHaveLength(1);
    await act(async () => primeiro.resolver(resposta(pedidoBase({ itens: [monitor(4), mouse(1)] }))));

    expect(await screen.findByText("Mouse atualizado.")).toBeInTheDocument();
    expect(chamadas(fetchFalso, "PUT").map(corpoDa).map((c) => c.quantidade)).toEqual([4, 3]);
    expect(campoMouse).toHaveValue("3");
    expect(quantidade()).toHaveValue("4");
  });

  it("depois de uma recusa a tela mostra o estoque atual", async () => {
    const usuario = userEvent.setup();
    let recusado = false;
    mockFetch((url, init) => {
      if (url.includes("/api/produtos?")) return resposta(pagina([]));
      if (init.method === "PUT") {
        recusado = true;
        return problema(409, "Estoque insuficiente.");
      }
      return resposta(pedidoBase({ itens: [{ ...monitor(2), estoque: recusado ? 0 : 3 }] }));
    });
    renderizar(<TelaEditarPedido codPedido={7} />);
    await screen.findByRole("region", { name: "Itens" });

    await usuario.clear(quantidade());
    await usuario.type(quantidade(), "4{Enter}");

    await waitFor(() => expect(quantidade()).toHaveValue("2"));
    await usuario.clear(quantidade());
    expect(screen.getByText("1 a 2")).toBeInTheDocument();
  });

  it("corrigir o preço apaga a mensagem de erro", async () => {
    const usuario = userEvent.setup();
    mockFetch(rotasEdicao());
    renderizar(<TelaEditarPedido codPedido={7} />);
    await screen.findByRole("region", { name: "Itens" });

    await usuario.clear(precoField());
    await usuario.type(precoField(), "0{Enter}");
    expect(await screen.findByText("Preço deve estar entre 0,01 e 9.999.999,99.")).toBeInTheDocument();
    await usuario.type(precoField(), "125000");

    expect(screen.queryByText("Preço deve estar entre 0,01 e 9.999.999,99.")).not.toBeInTheDocument();
  });

  it("quantidade apagada durante o envio volta ao valor enviado, e não ao antigo", async () => {
    const usuario = userEvent.setup();
    const primeiro = adiado();
    const fetchFalso = mockFetch(rotasEdicao(() => primeiro.promessa));
    renderizar(<TelaEditarPedido codPedido={7} />);
    await screen.findByRole("region", { name: "Itens" });

    await usuario.clear(quantidade());
    await usuario.type(quantidade(), "4{Enter}");
    await usuario.clear(quantidade());
    await usuario.tab();
    expect(quantidade()).toHaveValue("4");

    await act(async () => primeiro.resolver(resposta(pedidoBase({ itens: [monitor(4)] }))));
    expect(await screen.findByText("Monitor atualizado.")).toBeInTheDocument();
    expect(chamadas(fetchFalso, "PUT")).toHaveLength(1);
  });

  it("a resposta de um envio não desfaz o envio seguinte da mesma linha", async () => {
    const usuario = userEvent.setup();
    const [primeiro, segundo] = [adiado(), adiado()];
    mockFetch(rotasEdicao((_url, init) => (JSON.parse(String(init.body)).quantidade === 4 ? primeiro.promessa : segundo.promessa)));
    renderizar(<TelaEditarPedido codPedido={7} />);
    await screen.findByRole("region", { name: "Itens" });

    await usuario.clear(quantidade());
    await usuario.type(quantidade(), "4{Enter}");
    await usuario.clear(quantidade());
    await usuario.type(quantidade(), "3{Enter}");
    await act(async () => primeiro.resolver(resposta(pedidoBase({ itens: [monitor(4)] }))));
    expect(await screen.findByText("Monitor atualizado.")).toBeInTheDocument();
    expect(quantidade()).toHaveValue("3");

    await act(async () => segundo.resolver(resposta(pedidoBase({ itens: [monitor(3)] }))));
    expect(quantidade()).toHaveValue("3");
  });

  it("um envio aceito depois de uma recusa apaga a marca de não salvo", async () => {
    const usuario = userEvent.setup();
    const primeiro = adiado();
    mockFetch(
      rotasEdicao((_url, init) => {
        if (init.method !== "PUT") return resposta(pedidoBase());
        return JSON.parse(String(init.body)).quantidade === 4 ? primeiro.promessa : resposta(pedidoBase({ itens: [monitor(3)] }));
      }),
    );
    renderizar(<TelaEditarPedido codPedido={7} />);
    await screen.findByRole("region", { name: "Itens" });

    await usuario.clear(quantidade());
    await usuario.type(quantidade(), "4{Enter}");
    await usuario.clear(quantidade());
    await usuario.type(quantidade(), "3{Enter}");
    await act(async () => primeiro.resolver(problema(409, "Estoque insuficiente.")));

    expect(await screen.findByText("Monitor atualizado.")).toBeInTheDocument();
    expect(quantidade()).toHaveValue("3");
    expect(screen.queryByText("Não foi salvo.")).not.toBeInTheDocument();
  });

  it("Adicionar clicado enquanto um item é salvo entra na fila", async () => {
    const usuario = userEvent.setup();
    const primeiro = adiado();
    const fetchFalso = mockFetch(rotasEdicao((_url, init) => (init.method === "PUT" ? primeiro.promessa : resposta(pedidoBase({ itens: [monitor(4)] })))));
    renderizar(<TelaEditarPedido codPedido={7} />);
    const [adicionar] = await screen.findAllByRole("button", { name: "Adicionar" });

    await usuario.clear(quantidade());
    await usuario.type(quantidade(), "4{Enter}");
    await usuario.click(adicionar);
    expect(chamadas(fetchFalso, "PUT")).toHaveLength(1);
    expect(chamadas(fetchFalso, "POST")).toHaveLength(0);
    await act(async () => primeiro.resolver(resposta(pedidoBase({ itens: [monitor(4)] }))));

    await waitFor(() => expect(chamadas(fetchFalso, "POST")).toHaveLength(1));
  });
});
