import { expect, test } from "@playwright/test";
import {
  API,
  criarClienteApi,
  criarPedidoApi,
  criarProdutoApi,
  estoqueApi,
  incluirItemApi,
  sqlE2E,
  marcaNova,
} from "../../support";

// Regras que dependem de duas requisições ao mesmo tempo ou do banco, além da saúde da API e do Swagger.

test.describe("Regras pela API", () => {
  test("última unidade disputada: um 201 e um 409, estoque 0", async ({ request }) => {
    const produto = await criarProdutoApi(request, `Última Unidade ${marcaNova()}`, 20, 1);
    const p1 = await criarPedidoApi(request, (await criarClienteApi(request)).cnpj);
    const p2 = await criarPedidoApi(request, (await criarClienteApi(request)).cnpj);
    const [a, b] = await Promise.all([
      incluirItemApi(request, p1.codPedido, produto.codProduto, 1),
      incluirItemApi(request, p2.codPedido, produto.codProduto, 1),
    ]);
    expect([a.status(), b.status()].sort()).toEqual([201, 409]);
    const perdedor = a.status() === 409 ? a : b;
    expect((await perdedor.json()).detail).toMatch(/^Estoque insuficiente para /);
    expect(await estoqueApi(request, produto)).toBe(0);
  });

  test("duas inclusões simultâneas no mesmo pedido somam no total", async ({ request }) => {
    const pedido = await criarPedidoApi(request, (await criarClienteApi(request)).cnpj);
    const p1 = await criarProdutoApi(request, `Soma A ${marcaNova()}`, 10, 10);
    const p2 = await criarProdutoApi(request, `Soma B ${marcaNova()}`, 25.5, 10);
    const [a, b] = await Promise.all([
      incluirItemApi(request, pedido.codPedido, p1.codProduto, 2),
      incluirItemApi(request, pedido.codPedido, p2.codProduto, 3),
    ]);
    expect(a.status()).toBe(201);
    expect(b.status()).toBe(201);
    const atual = await (await request.get(`${API}/api/pedidos/${pedido.codPedido}`)).json();
    expect(atual.itens).toHaveLength(2);
    expect(atual.valorTotal).toBeCloseTo(20 + 76.5, 2);
  });

  test("pedido às 23:30 de Brasília conta no dia 10 e não no dia 11", async ({ request }) => {
    const cliente = await criarClienteApi(request);
    const pedido = await criarPedidoApi(request, cliente.cnpj);
    sqlE2E(`UPDATE Pedido SET DataPedido = '2026-03-10T23:30:00-03:00' WHERE CodPedido = ${Number(pedido.codPedido)}`);
    const noDia10 = await (await request.get(`${API}/api/pedidos?codCliente=${cliente.codCliente}&dataInicio=2026-03-10&dataFim=2026-03-10`)).json();
    expect(noDia10.itens.map((i: { codPedido: number }) => i.codPedido)).toContain(pedido.codPedido);
    const noDia11 = await (await request.get(`${API}/api/pedidos?codCliente=${cliente.codCliente}&dataInicio=2026-03-11&dataFim=2026-03-11`)).json();
    expect(noDia11.itens.map((i: { codPedido: number }) => i.codPedido)).not.toContain(pedido.codPedido);
  });

  test("Saúde: /health responde 200", async ({ request }) => {
    const resposta = await request.get(`${API}/health`);
    expect(resposta.status()).toBe(200);
    expect(await resposta.json()).toEqual({ status: "ok" });
  });

  test("o Swagger descreve o número da rota só como inteiro", async ({ request }) => {
    const descricao = await (await request.get(`${API}/openapi/v1.json`)).json();
    const [id] = descricao.paths["/api/pedidos/{id}"].get.parameters;
    expect(id.schema.type).toBe("integer");
  });

  test("o Swagger carrega o visual do sistema", async ({ request }) => {
    const tema = await request.get(`${API}/swagger-ui/tema.css`);
    expect(tema.status()).toBe(200);
  });

  test("o Swagger explica cada rota e traz os envios preenchidos", async ({ request }) => {
    const descricao = await (await request.get(`${API}/openapi/v1.json`)).json();
    const rotas = Object.values(descricao.paths).flatMap((metodos) => Object.values(metodos as object));
    expect(rotas.every((rota) => rota.summary)).toBe(true);
    for (const nome of ["CriarClienteRequest", "CriarProdutoRequest", "CriarPedidoRequest", "AdicionarItemRequest", "AlterarItemRequest"]) {
      expect(descricao.components.schemas[nome].examples?.[0], nome).toBeTruthy();
    }
  });
});
