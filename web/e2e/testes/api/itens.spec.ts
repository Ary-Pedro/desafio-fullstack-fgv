import { expect, test, type APIRequestContext } from "@playwright/test";
import { API, criarPedidoNovo, criarProdutoApi, esperarRecusa, estoqueApi, incluirItemApi, type Pedido, type Produto, marcaNova } from "../../support";

const QUANTIDADE = "Quantidade deve estar entre 1 e 100.000.";
const PRECO = "Preço deve estar entre 0,01 e 9.999.999,99.";

/** Cinco produtos de R$ 10, R$ 20, R$ 30, R$ 40 e R$ 50, com 10 unidades cada. */
async function cincoProdutos(request: APIRequestContext) {
  const grupo = marcaNova();
  const produtos: Produto[] = [];
  for (let i = 1; i <= 5; i++) produtos.push(await criarProdutoApi(request, `${grupo} Item ${i}`, i * 10, 10));
  return produtos;
}

/** Pedido com duas unidades de cada um dos cinco produtos: total de R$ 300. */
async function pedidoComCinco(request: APIRequestContext) {
  const { codPedido } = await criarPedidoNovo(request);
  const produtos = await cincoProdutos(request);
  for (const produto of produtos) expect((await incluirItemApi(request, codPedido, produto.codProduto, 2)).status()).toBe(201);
  return { rota: `/api/pedidos/${codPedido}`, produtos };
}

const ler = async (request: APIRequestContext, rota: string): Promise<Pedido> => (await request.get(API + rota)).json();

test.describe("POST /api/pedidos/{id}/itens", () => {
  test("inclui cinco itens: o total sobe e o estoque baixa a cada um", async ({ request }) => {
    const { codPedido } = await criarPedidoNovo(request);
    let total = 0;
    for (const [i, produto] of (await cincoProdutos(request)).entries()) {
      // Do primeiro ao último, a quantidade vai de 6 a 10. A última leva todo o estoque.
      const quantidade = i + 6;
      const r = await incluirItemApi(request, codPedido, produto.codProduto, quantidade);
      expect(r.status(), await r.text()).toBe(201);
      total += produto.preco * quantidade;
      const pedido: Pedido = await r.json();
      expect(pedido.valorTotal).toBe(total);
      expect(pedido.itens).toHaveLength(i + 1);
      expect(await estoqueApi(request, produto)).toBe(10 - quantidade);
    }
  });

  test("recusa cada envio inválido, sem mudar o pedido nem o estoque", async ({ request }) => {
    const { rota, produtos } = await pedidoComCinco(request);
    const antes = await ler(request, rota);
    const novo = await criarProdutoApi(request, `Recusado ${marcaNova()}`, 5, 3);
    const semEstoque = await criarProdutoApi(request, `Esgotado ${marcaNova()}`, 5, 0);
    const recusas: [object, number, string][] = [
      [{ quantidade: 1 }, 400, "Produto inválido."],
      [{ codProduto: 0, quantidade: 1 }, 400, "Produto inválido."],
      [{ codProduto: "1", quantidade: 1 }, 400, "Valor inválido no campo codProduto."],
      [{ codProduto: novo.codProduto }, 400, QUANTIDADE],
      [{ codProduto: novo.codProduto, quantidade: 0 }, 400, QUANTIDADE],
      [{ codProduto: novo.codProduto, quantidade: -1 }, 400, QUANTIDADE],
      [{ codProduto: novo.codProduto, quantidade: 100001 }, 400, QUANTIDADE],
      [{ codProduto: novo.codProduto, quantidade: 1.5 }, 400, "Valor inválido no campo quantidade."],
      [{ codProduto: 999999, quantidade: 1 }, 404, "Produto não encontrado."],
      [{ codProduto: produtos[0].codProduto, quantidade: 1 }, 409, "Produto já está no pedido. Altere a quantidade."],
      [{ codProduto: novo.codProduto, quantidade: 4 }, 409, `Estoque insuficiente para ${novo.nome}: disponível 3.`],
      [{ codProduto: semEstoque.codProduto, quantidade: 1 }, 409, `Estoque insuficiente para ${semEstoque.nome}: disponível 0.`],
    ];
    for (const [corpo, status, mensagem] of recusas)
      await esperarRecusa(request, { metodo: "post", rota: `${rota}/itens`, corpo, status, mensagem });
    await esperarRecusa(request, { metodo: "post", rota: "/api/pedidos/999999/itens", corpo: { codProduto: novo.codProduto, quantidade: 1 }, status: 404, mensagem: "Pedido não encontrado." });
    expect(await ler(request, rota)).toEqual(antes);
    expect(await estoqueApi(request, novo)).toBe(3);
  });
});

test.describe("PUT /api/pedidos/{id}/itens/{codProduto}", () => {
  test("altera os cinco itens: aumenta, diminui, troca o preço, troca os dois e repete o valor", async ({ request }) => {
    const { rota, produtos } = await pedidoComCinco(request);
    const mudancas = [
      { quantidade: 10, precoUnitario: 10, estoque: 0, total: 380 },
      { quantidade: 1, precoUnitario: 20, estoque: 9, total: 360 },
      { quantidade: 2, precoUnitario: 0.01, estoque: 8, total: 300.02 },
      { quantidade: 5, precoUnitario: 9.5, estoque: 5, total: 267.52 },
      { quantidade: 2, precoUnitario: 50, estoque: 8, total: 267.52 },
    ];
    for (const [i, { quantidade, precoUnitario, estoque, total }] of mudancas.entries()) {
      const { codProduto } = produtos[i];
      const r = await request.put(`${API}${rota}/itens/${codProduto}`, { data: { quantidade, precoUnitario } });
      expect(r.status(), await r.text()).toBe(200);
      const pedido: Pedido = await r.json();
      expect(pedido.itens.find((item) => item.codProduto === codProduto)).toMatchObject({ quantidade, precoUnitario });
      expect(pedido.valorTotal).toBe(total);
      expect(await estoqueApi(request, produtos[i])).toBe(estoque);
    }
  });

  test("recusa cada alteração inválida, sem mudar o pedido nem o estoque", async ({ request }) => {
    const { rota, produtos } = await pedidoComCinco(request);
    const antes = await ler(request, rota);
    const [produto] = produtos;
    const fora = await criarProdutoApi(request, `Fora ${marcaNova()}`, 5, 3);
    const recusas: [object, number, string][] = [
      [{ precoUnitario: 10 }, 400, QUANTIDADE],
      [{ quantidade: 0, precoUnitario: 10 }, 400, QUANTIDADE],
      [{ quantidade: -1, precoUnitario: 10 }, 400, QUANTIDADE],
      [{ quantidade: 100001, precoUnitario: 10 }, 400, QUANTIDADE],
      [{ quantidade: "2", precoUnitario: 10 }, 400, "Valor inválido no campo quantidade."],
      [{ quantidade: 2 }, 400, PRECO],
      [{ quantidade: 2, precoUnitario: 0 }, 400, PRECO],
      [{ quantidade: 2, precoUnitario: 10000000 }, 400, PRECO],
      [{ quantidade: 2, precoUnitario: 1.234 }, 400, "Preço deve ter no máximo 2 casas decimais."],
      [{ quantidade: 2, precoUnitario: "10" }, 400, "Valor inválido no campo precoUnitario."],
      // Tem 2 no pedido e 8 no estoque: o máximo é 10.
      [{ quantidade: 11, precoUnitario: 10 }, 409, `Estoque insuficiente para ${produto.nome}: disponível 8.`],
    ];
    for (const [corpo, status, mensagem] of recusas)
      await esperarRecusa(request, { metodo: "put", rota: `${rota}/itens/${produto.codProduto}`, corpo, status, mensagem });
    const corpo = { quantidade: 1, precoUnitario: 1 };
    await esperarRecusa(request, { metodo: "put", rota: `${rota}/itens/${fora.codProduto}`, corpo, status: 404, mensagem: "Item não encontrado no pedido." });
    await esperarRecusa(request, { metodo: "put", rota: `${rota}/itens/999999`, corpo, status: 404, mensagem: "Produto não encontrado." });
    await esperarRecusa(request, { metodo: "put", rota: `/api/pedidos/999999/itens/${produto.codProduto}`, corpo, status: 404, mensagem: "Pedido não encontrado." });
    expect(await ler(request, rota)).toEqual(antes);
  });
});

test.describe("DELETE /api/pedidos/{id}/itens/{codProduto}", () => {
  test("remove os cinco itens: o total desce até zero e o estoque volta", async ({ request }) => {
    const { rota, produtos } = await pedidoComCinco(request);
    let total = 300;
    for (const [i, produto] of produtos.entries()) {
      const r = await request.delete(`${API}${rota}/itens/${produto.codProduto}`);
      expect(r.status(), await r.text()).toBe(200);
      total -= produto.preco * 2;
      const pedido: Pedido = await r.json();
      expect(pedido.valorTotal).toBe(total);
      expect(pedido.itens).toHaveLength(4 - i);
      expect(await estoqueApi(request, produto)).toBe(10);
    }
    // Remover de novo não devolve o estoque outra vez.
    await esperarRecusa(request, { metodo: "delete", rota: `${rota}/itens/${produtos[0].codProduto}`, status: 404, mensagem: "Item não encontrado no pedido." });
    expect(await estoqueApi(request, produtos[0])).toBe(10);
  });

  test("recusa pedido que não existe", async ({ request }) => {
    await esperarRecusa(request, { metodo: "delete", rota: "/api/pedidos/999999/itens/1", status: 404, mensagem: "Pedido não encontrado." });
  });
});
