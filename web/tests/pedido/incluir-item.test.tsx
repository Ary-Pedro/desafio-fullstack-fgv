import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { TelaEditarPedido } from "@/components/telas/TelaEditarPedido";
import {
  adiado,
  chamadas,
  corpoDa,
  mockFetch,
  pagina,
  pedidoBase,
  problema,
  renderizar,
  resposta,
  rotasEdicao,
} from "../apoio";

// Formulário de um produto da lista "Produtos", achado pelo campo de quantidade dele.
const produtosRegiao = () => within(screen.getByRole("region", { name: "Produtos" }));
const formDoProduto = (nome: string) =>
  produtosRegiao().getByRole("textbox", { name: `Quantidade de ${nome}` }).closest("form") as HTMLElement;

// Espera a seção de produtos carregar com o produto indicado.
async function produtosCarregados(nome: string) {
  await within(await screen.findByRole("region", { name: "Produtos" })).findByText(nome);
}

const pedidoComDoisMonitores = () =>
  pedidoBase({
    valorTotal: 3750,
    itens: [{ codProduto: 10, nomeProduto: "Monitor", quantidade: 3, precoUnitario: 1250, subtotal: 3750, estoque: 2 }],
  });

describe("Incluir item", () => {
  it("inclui o produto, avisa, atualiza o total e volta a quantidade para 1", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = mockFetch(rotasEdicao((url, init) => {
      if (init.method === "POST") return resposta(pedidoComDoisMonitores());
      return resposta(pedidoBase());
    }));
    renderizar(<TelaEditarPedido codPedido={7} />);
    await produtosCarregados("Monitor");

    const quantidade = produtosRegiao().getByRole("textbox", { name: "Quantidade de Monitor" });
    await usuario.clear(quantidade);
    await usuario.type(quantidade, "1");
    await usuario.click(within(formDoProduto("Monitor")).getByRole("button", { name: "Adicionar" }));

    expect(await screen.findByText("Monitor incluído no pedido.")).toBeInTheDocument();
    expect(corpoDa(chamadas(fetchFalso, "POST", "/itens")[0])).toEqual({ codProduto: 10, quantidade: 1 });
    expect(await screen.findByText("Total do pedido")).toBeInTheDocument();
    expect(screen.getByText("Total do pedido").nextElementSibling).toHaveTextContent(/R\$\s3\.750,00/);
    expect(produtosRegiao().getByRole("textbox", { name: "Quantidade de Monitor" })).toHaveValue("1");
  });

  it("quantidade acima do estoque trava no máximo e envia só o disponível", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = mockFetch(rotasEdicao((_url, init) => (init.method === "POST" ? resposta(pedidoComDoisMonitores()) : resposta(pedidoBase()))));
    renderizar(<TelaEditarPedido codPedido={7} />);
    await produtosCarregados("Monitor");

    const quantidade = produtosRegiao().getByRole("textbox", { name: "Quantidade de Monitor" });
    await usuario.clear(quantidade);
    await usuario.type(quantidade, "9");

    expect(quantidade).toHaveValue("3");
    expect(screen.getByText("Máx. 3")).toBeInTheDocument();

    await usuario.click(within(formDoProduto("Monitor")).getByRole("button", { name: "Adicionar" }));
    await waitFor(() => expect(chamadas(fetchFalso, "POST", "/itens")).toHaveLength(1));
    expect(corpoDa(chamadas(fetchFalso, "POST", "/itens")[0]).quantidade).toBe(3);
  });

  it("sem estoque, o produto não inclui nada ao clicar em Adicionar", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = mockFetch(rotasEdicao());
    renderizar(<TelaEditarPedido codPedido={7} />);
    await produtosCarregados("Teclado");

    expect(screen.getByText("Sem estoque")).toBeInTheDocument();
    await usuario.click(within(formDoProduto("Teclado")).getByRole("button", { name: "Adicionar" }));

    expect(chamadas(fetchFalso, "POST")).toHaveLength(0);
  });

  it("quantidade zerada volta para 1 e Enter não envia", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = mockFetch(rotasEdicao());
    renderizar(<TelaEditarPedido codPedido={7} />);
    await produtosCarregados("Monitor");

    const quantidade = produtosRegiao().getByRole("textbox", { name: "Quantidade de Monitor" });
    await usuario.clear(quantidade);
    await usuario.type(quantidade, "0{Enter}");

    expect(chamadas(fetchFalso, "POST")).toHaveLength(0);
    expect(quantidade).toHaveValue("1");
  });

  it("campo vazio + clique em Adicionar não envia", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = mockFetch(rotasEdicao());
    renderizar(<TelaEditarPedido codPedido={7} />);
    await produtosCarregados("Monitor");

    const quantidade = produtosRegiao().getByRole("textbox", { name: "Quantidade de Monitor" });
    await usuario.clear(quantidade);
    await usuario.click(within(formDoProduto("Monitor")).getByRole("button", { name: "Adicionar" }));

    expect(chamadas(fetchFalso, "POST")).toHaveLength(0);
  });

  it("recusa da API (sem estoque) mostra o erro e mantém a quantidade digitada", async () => {
    const usuario = userEvent.setup();
    mockFetch(rotasEdicao((_url, init) => (init.method === "POST" ? problema(409, "Estoque insuficiente.") : resposta(pedidoBase()))));
    renderizar(<TelaEditarPedido codPedido={7} />);
    await produtosCarregados("Monitor");

    const quantidade = produtosRegiao().getByRole("textbox", { name: "Quantidade de Monitor" });
    await usuario.clear(quantidade);
    await usuario.type(quantidade, "2");
    await usuario.click(within(formDoProduto("Monitor")).getByRole("button", { name: "Adicionar" }));

    expect(await screen.findByText("Estoque insuficiente.")).toBeInTheDocument();
    expect(quantidade).toHaveValue("2");
  });

  it("clique duplo em Adicionar inclui uma vez", async () => {
    const usuario = userEvent.setup();
    const espera = adiado();
    const fetchFalso = mockFetch(rotasEdicao((_url, init) => (init.method === "POST" ? espera.promessa : resposta(pedidoBase()))));
    renderizar(<TelaEditarPedido codPedido={7} />);
    await produtosCarregados("Monitor");

    await usuario.dblClick(within(formDoProduto("Monitor")).getByRole("button", { name: "Adicionar" }));
    await waitFor(() => expect(chamadas(fetchFalso, "POST")).not.toHaveLength(0));
    espera.resolver(resposta(pedidoComDoisMonitores()));

    expect(await screen.findByText("Monitor incluído no pedido.")).toBeInTheDocument();
    expect(chamadas(fetchFalso, "POST")).toHaveLength(1);
  });

  it("API fora do ar avisa o erro e não muda a lista", async () => {
    const usuario = userEvent.setup();
    mockFetch(rotasEdicao((_url, init) => {
      if (init.method === "POST") throw new TypeError("Failed to fetch");
      return resposta(pedidoBase());
    }));
    renderizar(<TelaEditarPedido codPedido={7} />);
    await produtosCarregados("Monitor");

    await usuario.click(within(formDoProduto("Monitor")).getByRole("button", { name: "Adicionar" }));

    expect(await screen.findByText("Não foi possível falar com a API.")).toBeInTheDocument();
  });

  it("sem produtos cadastrados mostra o aviso na seção de produtos", async () => {
    mockFetch((url) => (url.includes("/api/produtos?") ? resposta(pagina([])) : resposta(pedidoBase())));
    renderizar(<TelaEditarPedido codPedido={7} />);
    expect(await screen.findByText("Nenhum produto cadastrado.")).toBeInTheDocument();
  });

  it("pedido inexistente mostra o erro e o caminho de volta", async () => {
    mockFetch(() => problema(404, "Pedido não encontrado."));
    renderizar(<TelaEditarPedido codPedido={99} />);
    expect(await screen.findByText("Pedido não encontrado.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voltar para pedidos" })).toHaveAttribute("href", "/");
  });
});
