import { expect, test } from "@playwright/test";
import { API, criarProdutoApi, esperarRecusa, estoqueApi, type Produto, marcaNova } from "../../support";

const PRECO = "Preço deve estar entre 0,01 e 9.999.999,99.";
const ESTOQUE = "Estoque deve estar entre 0 e 1.000.000.";
const QUANTIDADE = "Quantidade deve estar entre 1 e 100.000.";

test.describe("POST /api/produtos", () => {
  test("cadastra cinco produtos, incluindo os menores e os maiores valores", async ({ request }) => {
    const envios = [
      { nome: "Menor preço, sem estoque", preco: 0.01, estoque: 0 },
      { nome: "Maior preço e estoque", preco: 9999999.99, estoque: 1000000 },
      { nome: "Preço inteiro", preco: 15, estoque: 1 },
      { nome: "P".repeat(150), preco: 899.9, estoque: 7 },
      { nome: "  Espaços nas pontas  ", preco: 10.55, estoque: 20 },
    ];
    for (const envio of envios) {
      const r = await request.post(`${API}/api/produtos`, { data: envio });
      expect(r.status(), await r.text()).toBe(201);
      const produto: Produto = await r.json();
      expect(produto).toMatchObject({ ...envio, nome: envio.nome.trim() });
      expect(await (await request.get(r.headers().location)).json()).toEqual(produto);
    }
  });

  const recusas: [string, object, string][] = [
    ["sem nome", { nome: undefined }, "Nome é obrigatório."],
    ["nome só com espaços", { nome: "   " }, "Nome é obrigatório."],
    ["nome com 151 caracteres", { nome: "P".repeat(151) }, "Nome deve ter até 150 caracteres."],
    ["sem preço", { preco: undefined }, PRECO],
    ["preço zero", { preco: 0 }, PRECO],
    ["preço negativo", { preco: -1 }, PRECO],
    ["preço acima do máximo", { preco: 10000000 }, PRECO],
    ["preço com 3 casas", { preco: 10.999 }, "Preço deve ter no máximo 2 casas decimais."],
    ["preço em texto", { preco: "10" }, "Valor inválido no campo preco."],
    ["sem estoque", { estoque: undefined }, "Estoque é obrigatório."],
    ["estoque negativo", { estoque: -1 }, ESTOQUE],
    ["estoque acima do máximo", { estoque: 1000001 }, ESTOQUE],
    ["estoque quebrado", { estoque: 1.5 }, "Valor inválido no campo estoque."],
  ];
  for (const [caso, troca, mensagem] of recusas)
    test(`recusa ${caso}`, async ({ request }) => {
      await esperarRecusa(request, { metodo: "post", rota: "/api/produtos", corpo: { nome: "Caneta", preco: 5, estoque: 1, ...troca }, status: 400, mensagem });
    });
});

test.describe("Consulta de produtos", () => {
  const grupo = `Lâmpada ${marcaNova()}`;
  let produtos: Produto[];
  test.beforeAll(async ({ request }) => {
    produtos = [];
    for (const [i, letra] of ["C", "A", "E", "B", "D"].entries()) produtos.push(await criarProdutoApi(request, `${grupo} ${letra}`, 10 + i, i));
    produtos.sort((a, b) => a.nome.localeCompare(b.nome));
  });

  test("GET /api/produtos: acha os cinco sem acento, em ordem de nome e em páginas", async ({ request }) => {
    const listar = async (parametros: Record<string, string>) => (await request.get(`${API}/api/produtos`, { params: parametros })).json();
    const busca = grupo.replace("Lâmpada", "LAMPADA");
    expect(await listar({ busca })).toEqual({ itens: produtos, total: 5, page: 1, pageSize: 20 });
    expect(await listar({ busca, page: "3", pageSize: "2" })).toEqual({ itens: produtos.slice(4), total: 5, page: 3, pageSize: 2 });
    expect(await listar({ busca, page: "9" })).toMatchObject({ itens: [], total: 5 });
    expect(await listar({ busca: `${grupo}%` })).toMatchObject({ itens: [], total: 0 });
  });

  test("GET /api/produtos/{id}: abre cada um dos cinco e recusa os que não existem", async ({ request }) => {
    for (const produto of produtos)
      expect(await (await request.get(`${API}/api/produtos/${produto.codProduto}`)).json()).toEqual(produto);
    for (const codigo of [0, -1, 999999])
      await esperarRecusa(request, { metodo: "get", rota: `/api/produtos/${codigo}`, status: 404, mensagem: "Produto não encontrado." });
  });
});

test.describe("POST /api/produtos/{id}/estoque", () => {
  test("cinco entradas seguidas se somam até o máximo, e a seguinte é recusada", async ({ request }) => {
    const produto = await criarProdutoApi(request, `Entradas ${marcaNova()}`, 1, 899_990);
    let estoque = produto.estoque;
    for (const quantidade of [1, 2, 3, 4, 100_000]) {
      const r = await request.post(`${API}/api/produtos/${produto.codProduto}/estoque`, { data: { quantidade } });
      expect(r.status(), await r.text()).toBe(200);
      estoque += quantidade;
      expect(await r.json()).toEqual({ ...produto, estoque });
    }
    expect(estoque).toBe(1_000_000);
    await esperarRecusa(request, { metodo: "post", rota: `/api/produtos/${produto.codProduto}/estoque`, corpo: { quantidade: 1 }, status: 409, mensagem: "O estoque passaria do máximo de 1.000.000 unidades." });
    expect(await estoqueApi(request, produto)).toBe(1_000_000);
  });

  test("recusa quantidade inválida e produto que não existe, sem mexer no estoque", async ({ request }) => {
    const produto = await criarProdutoApi(request, `Sem entrada ${marcaNova()}`, 1, 5);
    const recusas: [unknown, string][] = [
      [undefined, "Quantidade é obrigatória."],
      [0, QUANTIDADE],
      [-1, QUANTIDADE],
      [100001, QUANTIDADE],
      [1.5, "Valor inválido no campo quantidade."],
      ["1", "Valor inválido no campo quantidade."],
    ];
    for (const [quantidade, mensagem] of recusas)
      await esperarRecusa(request, { metodo: "post", rota: `/api/produtos/${produto.codProduto}/estoque`, corpo: { quantidade }, status: 400, mensagem });
    await esperarRecusa(request, { metodo: "post", rota: "/api/produtos/999999/estoque", corpo: { quantidade: 1 }, status: 404, mensagem: "Produto não encontrado." });
    expect(await estoqueApi(request, produto)).toBe(5);
  });
});
