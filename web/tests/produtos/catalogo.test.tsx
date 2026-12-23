import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TelaDetalhePedido } from "@/components/telas/TelaDetalhePedido";
import { TelaEditarPedido } from "@/components/telas/TelaEditarPedido";
import { TelaNovoProduto } from "@/components/telas/TelaNovoProduto";
import { chamadas, corpoDa, mockFetch, pagina, pedidoBase, problema, produtosBase, renderizar, resposta } from "../apoio";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/" }));

const estoque = () => within(screen.getByRole("region", { name: "Entrada de estoque" }));
const unidades = (nome: string) => estoque().getByRole("textbox", { name: `Unidades a dar entrada em ${nome}` });

// Lista de produtos paginada, com o `total` pedido, e a entrada de estoque respondida por `entrada`.
const rotas = (entrada = () => resposta({ ...produtosBase()[1], estoque: 5 }), total = 2) =>
  mockFetch((url, init) => {
    if (init.method === "POST" && url.endsWith("/estoque")) return entrada();
    if (url.includes("/api/produtos?")) return resposta(pagina(produtosBase(), total, Number(new URL(url).searchParams.get("page")), 10));
    return problema(599, `rota não mockada: ${url}`);
  });

describe("entrada de estoque", () => {
  async function abrir() {
    renderizar(<TelaNovoProduto />);
    await screen.findByText("Teclado");
    return userEvent.setup();
  }

  it("envia a quantidade, avisa, limpa o campo e relê a lista", async () => {
    const fetchFalso = rotas();
    const usuario = await abrir();
    const antes = chamadas(fetchFalso, "GET", "/api/produtos?").length;

    await usuario.type(unidades("Teclado"), "5");
    await usuario.click(within(unidades("Teclado").closest("form") as HTMLElement).getByRole("button", { name: "Dar entrada" }));

    expect(await screen.findByText("Entrada registrada em Teclado.")).toBeInTheDocument();
    expect(corpoDa(chamadas(fetchFalso, "POST", "/api/produtos/11/estoque")[0])).toEqual({ quantidade: 5 });
    expect(unidades("Teclado")).toHaveValue("");
    await waitFor(() => expect(chamadas(fetchFalso, "GET", "/api/produtos?").length).toBeGreaterThan(antes));
  });

  it("campo vazio não envia", async () => {
    const fetchFalso = rotas();
    const usuario = await abrir();

    await usuario.type(unidades("Teclado"), "{Enter}");

    expect(chamadas(fetchFalso, "POST")).toHaveLength(0);
  });

  it("a recusa da API aparece e a quantidade fica no campo", async () => {
    rotas(() => problema(409, "O estoque passaria de 1.000.000."));
    const usuario = await abrir();

    await usuario.type(unidades("Monitor"), "7{Enter}");

    expect(await screen.findByText("O estoque passaria de 1.000.000.")).toBeInTheDocument();
    expect(unidades("Monitor")).toHaveValue("7");
  });
});

describe("busca e páginas de produtos", () => {
  it("a busca consulta a API pelo nome e diz quando nada é encontrado", async () => {
    const fetchFalso = mockFetch((url) => resposta(pagina(new URL(url).searchParams.get("busca") ? [] : produtosBase())));
    renderizar(<TelaNovoProduto />);
    await screen.findByText("Teclado");

    await userEvent.setup().type(screen.getByRole("searchbox", { name: "Buscar produto" }), "cabo");

    expect(await screen.findByText("Nenhum produto encontrado.")).toBeInTheDocument();
    expect(chamadas(fetchFalso, "GET", "busca=cabo")).toHaveLength(1);
  });

  it("a busca que veio no endereço já abre filtrada", async () => {
    const fetchFalso = rotas();
    renderizar(<TelaNovoProduto busca="Teclado" />);
    await screen.findByText("Teclado");

    expect(screen.getByRole("searchbox", { name: "Buscar produto" })).toHaveValue("Teclado");
    expect(chamadas(fetchFalso, "GET", "busca=Teclado")).toHaveLength(1);
  });

  it("com mais de uma página, Próxima pede a seguinte", async () => {
    const fetchFalso = rotas(undefined, 25);
    renderizar(<TelaNovoProduto />);
    await screen.findByText("Página 1 de 3 · 25 produtos");

    await userEvent.setup().click(screen.getByRole("button", { name: "Próxima" }));

    expect(await screen.findByText("Página 2 de 3 · 25 produtos")).toBeInTheDocument();
    expect(chamadas(fetchFalso, "GET", "page=2")).toHaveLength(1);
  });

  it("produto sem estoque leva à entrada de estoque com o nome na busca", async () => {
    mockFetch((url) => (url.includes("/api/produtos?") ? resposta(pagina(produtosBase())) : resposta(pedidoBase())));
    renderizar(<TelaEditarPedido codPedido={7} />);

    const atalho = await screen.findByRole("link", { name: "Dar entrada de Teclado" });

    expect(atalho).toHaveAttribute("href", "/produtos/novo?busca=Teclado");
    expect(screen.queryByRole("link", { name: "Dar entrada de Monitor" })).not.toBeInTheDocument();
  });
});

describe("imprimir o pedido", () => {
  it("o botão chama a impressão do navegador", async () => {
    mockFetch(() => resposta(pedidoBase()));
    const imprimir = vi.fn();
    vi.stubGlobal("print", imprimir);
    renderizar(<TelaDetalhePedido codPedido={7} />);

    await userEvent.setup().click(await screen.findByRole("button", { name: "Imprimir" }));

    expect(imprimir).toHaveBeenCalledTimes(1);
  });
});
