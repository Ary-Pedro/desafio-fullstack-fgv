import { describe, expect, it } from "vitest";
import { api, ApiError, mensagemDeErro } from "@/lib/api";
import { chamadas, corpoDa, mockFetch, pagina, problema, resposta } from "../apoio";
import { cliente, pedidoBase } from "../apoio";

describe("Cadastrar cliente: chamada à API", () => {
  it("envia POST em JSON e devolve o cliente criado", async () => {
    const fetchFalso = mockFetch(() => resposta(cliente, 201));
    const criado = await api.criarCliente({ cnpj: "11.222.333/0001-81", nome: "Ana Ltda", email: "compras@ana.com.br" });

    expect(criado).toEqual(cliente);
    const [url, init] = fetchFalso.mock.calls[0];
    expect(String(url)).toMatch(/\/api\/clientes$/);
    expect(init?.method).toBe("POST");
    expect(init?.headers).toEqual({ "Content-Type": "application/json" });
    expect(corpoDa(fetchFalso.mock.calls[0])).toEqual({ cnpj: "11.222.333/0001-81", nome: "Ana Ltda", email: "compras@ana.com.br" });
  });

  it("leitura não envia Content-Type, que obrigaria o navegador a uma requisição extra", async () => {
    const fetchFalso = mockFetch(() => resposta(cliente));
    await api.obterCliente(1);
    expect(fetchFalso.mock.calls[0][1]?.headers).toBeUndefined();
  });

  it("CNPJ repetido (409) vira ApiError com a mensagem da API", async () => {
    mockFetch(() => problema(409, "CNPJ já cadastrado."));
    const erro = await api.criarCliente({ cnpj: "11222333000181", nome: "x", email: "x@x.com" }).catch((e) => e);
    expect(erro).toBeInstanceOf(ApiError);
    expect(erro).toMatchObject({ status: 409, message: "CNPJ já cadastrado." });
  });

  it("API fora do ar vira ApiError de status 0 com mensagem legível", async () => {
    mockFetch(() => {
      throw new TypeError("Failed to fetch");
    });
    const erro = await api.listarClientes({ busca: "", page: 1, pageSize: 8 }).catch((e) => e);
    expect(erro).toBeInstanceOf(ApiError);
    expect(erro).toMatchObject({ status: 0, message: "Não foi possível falar com a API." });
  });

  it("cancelamento (AbortError) passa adiante sem virar erro de API", async () => {
    const controle = new AbortController();
    mockFetch(() => {
      controle.abort();
      return Promise.reject(new DOMException("aborted", "AbortError"));
    });
    const erro = await api.listarClientes({ busca: "", page: 1, pageSize: 8 }, controle.signal).catch((e) => e);
    expect(erro).not.toBeInstanceOf(ApiError);
    expect(erro).toMatchObject({ name: "AbortError" });
  });
});

describe("erros de API no formato ProblemDetails", () => {
  it("usa o detail quando existe", async () => {
    mockFetch(() => problema(400, "Estoque insuficiente."));
    await expect(api.adicionarItem(7, 10, 2)).rejects.toMatchObject({ status: 400, message: "Estoque insuficiente." });
  });

  it("sem detail, usa a primeira mensagem de errors", async () => {
    mockFetch(() =>
      resposta({ title: "One or more validation errors occurred.", errors: { Preco: ["Preço deve ter até 2 casas."] } }, 400),
    );
    await expect(api.criarProduto({ nome: "x", preco: 1, estoque: 1 })).rejects.toMatchObject({
      message: "Preço deve ter até 2 casas.",
    });
  });

  it("sem detail nem errors, usa o title", async () => {
    mockFetch(() => resposta({ title: "Conflito." }, 409));
    await expect(api.criarPedido("11222333000181")).rejects.toMatchObject({ status: 409, message: "Conflito." });
  });

  it("corpo que não é JSON (ex.: página de erro do servidor) vira mensagem genérica", async () => {
    mockFetch(() => new Response("<html>erro</html>", { status: 500 }));
    await expect(api.listarProdutos({ busca: "", page: 1, pageSize: 10 })).rejects.toMatchObject({ status: 500, message: "Erro inesperado." });
  });

  it("resposta de erro sem corpo vira mensagem genérica com o status", async () => {
    mockFetch(() => new Response(null, { status: 503 }));
    await expect(api.listarPedidos({ page: 1 })).rejects.toMatchObject({ status: 503, message: "Erro inesperado." });
  });
});

describe("Consultar pedidos: montagem da busca", () => {
  it("manda só os filtros preenchidos", async () => {
    const fetchFalso = mockFetch(() => resposta({ itens: [], total: 0, page: 2, pageSize: 10 }));
    await api.listarPedidos({ dataInicio: "2026-05-01", dataFim: undefined, codCliente: 1, page: 2 });
    expect(String(fetchFalso.mock.calls[0][0])).toMatch(/\/api\/pedidos\?dataInicio=2026-05-01&codCliente=1&page=2$/);
  });

  it("campo vazio não vai para a URL", async () => {
    const fetchFalso = mockFetch(() => resposta({ itens: [], total: 0, page: 1, pageSize: 10 }));
    await api.listarPedidos({ dataInicio: "", page: 1 });
    expect(String(fetchFalso.mock.calls[0][0])).toMatch(/\/api\/pedidos\?page=1$/);
  });
});

describe("Chamadas dos itens e do pedido", () => {
  it("incluir item faz POST com código e quantidade", async () => {
    const fetchFalso = mockFetch(() => resposta(pedidoBase()));
    await api.adicionarItem(7, 10, 2);
    expect(chamadas(fetchFalso, "POST", "/api/pedidos/7/itens")).toHaveLength(1);
    expect(corpoDa(fetchFalso.mock.calls[0])).toEqual({ codProduto: 10, quantidade: 2 });
  });

  it("alterar item faz PUT com quantidade e preço", async () => {
    const fetchFalso = mockFetch(() => resposta(pedidoBase()));
    await api.alterarItem(7, 10, 4, 1300);
    expect(String(fetchFalso.mock.calls[0][0])).toMatch(/\/api\/pedidos\/7\/itens\/10$/);
    expect(corpoDa(fetchFalso.mock.calls[0])).toEqual({ quantidade: 4, precoUnitario: 1300 });
    expect(fetchFalso.mock.calls[0][1]?.method).toBe("PUT");
  });

  it("remover item faz DELETE do código do produto", async () => {
    const fetchFalso = mockFetch(() => resposta(pedidoBase({ itens: [] })));
    await api.removerItem(7, 10);
    expect(fetchFalso.mock.calls[0][1]?.method).toBe("DELETE");
    expect(String(fetchFalso.mock.calls[0][0])).toMatch(/\/api\/pedidos\/7\/itens\/10$/);
  });

  it("obter pedido faz GET e devolve o pedido", async () => {
    mockFetch(() => resposta(pedidoBase()));
    await expect(api.obterPedido(7)).resolves.toEqual(pedidoBase());
  });
});

describe("mensagemDeErro", () => {
  it("usa a mensagem de um Error", () => {
    expect(mensagemDeErro(new Error("falhou"))).toBe("falhou");
  });

  it("valor que não é Error vira mensagem genérica", () => {
    expect(mensagemDeErro("x")).toBe("Erro inesperado.");
  });
});

describe("listas com busca e página", () => {
  it("busca vazia não vai para o endereço", async () => {
    const fetchFalso = mockFetch(() => resposta(pagina([])));
    await api.listarProdutos({ busca: "", page: 2, pageSize: 10 });
    expect(String(fetchFalso.mock.calls[0][0])).toMatch(/\/api\/produtos\?page=2&pageSize=10$/);
  });

  it("a busca vai codificada no endereço", async () => {
    const fetchFalso = mockFetch(() => resposta(pagina([])));
    await api.listarClientes({ busca: "João & Cia", page: 1, pageSize: 8 });
    const url = new URL(String(fetchFalso.mock.calls[0][0]));
    expect(url.searchParams.get("busca")).toBe("João & Cia");
  });

  it("um cliente é consultado pelo código", async () => {
    const fetchFalso = mockFetch(() => resposta(cliente));
    await expect(api.obterCliente(1)).resolves.toEqual(cliente);
    expect(String(fetchFalso.mock.calls[0][0])).toMatch(/\/api\/clientes\/1$/);
  });

  it("a entrada de estoque envia só a quantidade", async () => {
    const fetchFalso = mockFetch(() => resposta({ codProduto: 10, nome: "Monitor", preco: 1, estoque: 8 }));
    await api.darEntrada(10, 5);
    expect(String(fetchFalso.mock.calls[0][0])).toMatch(/\/api\/produtos\/10\/estoque$/);
    expect(corpoDa(fetchFalso.mock.calls[0])).toEqual({ quantidade: 5 });
  });
});
