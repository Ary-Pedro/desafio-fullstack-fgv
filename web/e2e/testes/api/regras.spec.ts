import { expect, test } from "@playwright/test";
import {
  API,
  cnpjNovo,
  criarClienteApi,
  criarPedidoApi,
  criarProdutoApi,
  incluirItemApi,
  sqlE2E,
} from "../../support";

// Regras pela API (sem tela): o que o teste de unidade não alcança e os limites do contrato.

test.describe("Regras pela API", () => {
  test("última unidade disputada: um 201 e um 409, estoque 0", async ({ request }) => {
    const produto = await criarProdutoApi(request, `Última Unidade ${cnpjNovo().slice(-5)}`, 20, 1);
    const p1 = await criarPedidoApi(request, (await criarClienteApi(request)).cnpj);
    const p2 = await criarPedidoApi(request, (await criarClienteApi(request)).cnpj);
    const [a, b] = await Promise.all([
      incluirItemApi(request, p1.codPedido, produto.codProduto, 1),
      incluirItemApi(request, p2.codPedido, produto.codProduto, 1),
    ]);
    expect([a.status(), b.status()].sort()).toEqual([201, 409]);
    const perdedor = a.status() === 409 ? a : b;
    expect((await perdedor.json()).detail).toMatch(/^Estoque insuficiente para /);
    const produtos = (await (await request.get(`${API}/api/produtos`)).json()) as { codProduto: number; estoque: number }[];
    expect(produtos.find((p) => p.codProduto === produto.codProduto)?.estoque).toBe(0);
  });

  test("duas inclusões simultâneas no mesmo pedido somam no total", async ({ request }) => {
    const pedido = await criarPedidoApi(request, (await criarClienteApi(request)).cnpj);
    const p1 = await criarProdutoApi(request, `Soma A ${cnpjNovo().slice(-5)}`, 10, 10);
    const p2 = await criarProdutoApi(request, `Soma B ${cnpjNovo().slice(-5)}`, 25.5, 10);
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

  test("remover duas vezes devolve o estoque uma vez", async ({ request }) => {
    const pedido = await criarPedidoApi(request, (await criarClienteApi(request)).cnpj);
    const produto = await criarProdutoApi(request, `Remoção Dupla ${cnpjNovo().slice(-5)}`, 5, 5);
    await incluirItemApi(request, pedido.codPedido, produto.codProduto, 2);
    const url = `${API}/api/pedidos/${pedido.codPedido}/itens/${produto.codProduto}`;
    const primeira = await request.delete(url);
    expect(primeira.status()).toBe(200);
    const segunda = await request.delete(url);
    expect(segunda.status()).toBe(404);
    expect((await segunda.json()).detail).toBe("Item não encontrado no pedido.");
    const produtos = (await (await request.get(`${API}/api/produtos`)).json()) as { codProduto: number; estoque: number }[];
    expect(produtos.find((p) => p.codProduto === produto.codProduto)?.estoque).toBe(5);
  });

  test("produto repetido no pedido é 409 com a mensagem da regra", async ({ request }) => {
    const pedido = await criarPedidoApi(request, (await criarClienteApi(request)).cnpj);
    const produto = await criarProdutoApi(request, `Repetido ${cnpjNovo().slice(-5)}`, 5, 5);
    await incluirItemApi(request, pedido.codPedido, produto.codProduto, 1);
    const r = await incluirItemApi(request, pedido.codPedido, produto.codProduto, 1);
    expect(r.status()).toBe(409);
    expect((await r.json()).detail).toBe("Produto já está no pedido. Altere a quantidade.");
  });

  test("alterar acima do estoque é 409 e a quantidade fica como estava", async ({ request }) => {
    const pedido = await criarPedidoApi(request, (await criarClienteApi(request)).cnpj);
    const produto = await criarProdutoApi(request, `Alterar Limite ${cnpjNovo().slice(-5)}`, 5, 3);
    await incluirItemApi(request, pedido.codPedido, produto.codProduto, 2);
    const r = await request.put(`${API}/api/pedidos/${pedido.codPedido}/itens/${produto.codProduto}`, {
      data: { quantidade: 9, precoUnitario: 5 },
    });
    expect(r.status()).toBe(409);
    const atual = await (await request.get(`${API}/api/pedidos/${pedido.codPedido}`)).json();
    expect(atual.itens[0].quantidade).toBe(2);
  });

  test("alterar um item que não está no pedido é 404", async ({ request }) => {
    const pedido = await criarPedidoApi(request, (await criarClienteApi(request)).cnpj);
    const produto = await criarProdutoApi(request, `Fora ${cnpjNovo().slice(-5)}`, 5, 3);
    const r = await request.put(`${API}/api/pedidos/${pedido.codPedido}/itens/${produto.codProduto}`, {
      data: { quantidade: 1, precoUnitario: 5 },
    });
    expect(r.status()).toBe(404);
    expect((await r.json()).detail).toBe("Item não encontrado no pedido.");
  });

  test("pedido ou produto inexistente é 404", async ({ request }) => {
    const cliente = await criarClienteApi(request);
    const pedido = await criarPedidoApi(request, cliente.cnpj);
    const pedidoInexistente = await incluirItemApi(request, 999999, 1, 1);
    expect(pedidoInexistente.status()).toBe(404);
    expect((await pedidoInexistente.json()).detail).toBe("Pedido não encontrado.");
    const produtoInexistente = await incluirItemApi(request, pedido.codPedido, 999999, 1);
    expect(produtoInexistente.status()).toBe(404);
    expect((await produtoInexistente.json()).detail).toBe("Produto não encontrado.");
  });

  test("quantidade 0 e estoque -1 são 400; preço 0,01 é aceito", async ({ request }) => {
    const pedido = await criarPedidoApi(request, (await criarClienteApi(request)).cnpj);
    const produto = await criarProdutoApi(request, `Limites ${cnpjNovo().slice(-5)}`, 0.01, 5);
    expect(produto.preco).toBe(0.01);
    const zero = await incluirItemApi(request, pedido.codPedido, produto.codProduto, 0);
    expect(zero.status()).toBe(400);
    const negativo = await request.post(`${API}/api/produtos`, { data: { nome: "Negativo", preco: 5, estoque: -1 } });
    expect(negativo.status()).toBe(400);
  });

  test("preço com 3 casas ou acima do teto é 400", async ({ request }) => {
    const comTresCasas = await request.post(`${API}/api/produtos`, { data: { nome: "Três casas", preco: 10.999, estoque: 1 } });
    expect(comTresCasas.status()).toBe(400);
    const acimaDoTeto = await request.post(`${API}/api/produtos`, { data: { nome: "Teto", preco: 10000000, estoque: 1 } });
    expect(acimaDoTeto.status()).toBe(400);
    const noTeto = await request.post(`${API}/api/produtos`, { data: { nome: "No teto", preco: 9999999.99, estoque: 1000000 } });
    expect(noTeto.status()).toBe(201);
  });

  test("CNPJ inválido é 400; não cadastrado é 404; repetido é 409 com ou sem máscara", async ({ request }) => {
    const invalido = await request.post(`${API}/api/pedidos`, { data: { cnpj: "11222333000180" } });
    expect(invalido.status()).toBe(400);
    expect((await invalido.json()).detail).toBe("CNPJ inválido.");
    const naoCadastrado = await request.post(`${API}/api/pedidos`, { data: { cnpj: "12ABC34501DE35" } });
    expect(naoCadastrado.status()).toBe(404);
    expect((await naoCadastrado.json()).detail).toBe("Cliente não cadastrado para este CNPJ.");
    const cnpj = cnpjNovo();
    await criarClienteApi(request, cnpj);
    const repetido = await request.post(`${API}/api/clientes`, { data: { cnpj, nome: "Outro", email: "outro@exemplo.com.br" } });
    expect(repetido.status()).toBe(409);
    expect((await repetido.json()).detail).toBe("CNPJ já cadastrado.");
    const mascarado = `${cnpj.slice(0, 2)}.${cnpj.slice(2, 5)}.${cnpj.slice(5, 8)}/${cnpj.slice(8, 12)}-${cnpj.slice(12)}`;
    const repetidoComMascara = await request.post(`${API}/api/clientes`, { data: { cnpj: mascarado, nome: "Outro", email: "outro@exemplo.com.br" } });
    expect(repetidoComMascara.status()).toBe(409);
  });

  test("período invertido e pageSize 101 são 400", async ({ request }) => {
    const invertido = await request.get(`${API}/api/pedidos?dataInicio=2026-03-11&dataFim=2026-03-10`);
    expect(invertido.status()).toBe(400);
    expect((await invertido.json()).detail).toBe("Data inicial maior que a data final.");
    const grande = await request.get(`${API}/api/pedidos?pageSize=101`);
    expect(grande.status()).toBe(400);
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
