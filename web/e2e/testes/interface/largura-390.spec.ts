import { expect, test } from "@playwright/test";
import { abrirPedidos, cnpjNovo, criarClienteApi, criarPedidoApi, criarProdutoApi, incluirItemApi, linhaDoProduto, procurarProduto } from "../../support";

// Largura 390 px (celular): sem rolagem horizontal da página e ações visíveis.
test.use({ viewport: { width: 390, height: 844 } });

const semRolagemHorizontal = (page: import("@playwright/test").Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test.describe("Largura 390 px", () => {
  test("a lista cabe na largura e o botão Novo pedido aparece", async ({ page, request }) => {
    const cliente = await criarClienteApi(request, cnpjNovo());
    await criarPedidoApi(request, cliente.cnpj);
    await abrirPedidos(page);
    await expect(page.getByRole("link", { name: "Pedidos", exact: true })).toBeVisible();
    await expect(page.getByRole("main").getByRole("button", { name: "Novo pedido" }).first()).toBeVisible();
    expect(await semRolagemHorizontal(page)).toBeLessThanOrEqual(0);
  });

  test("a edição mostra produtos, Adicionar e o total ao rolar", async ({ page, request }) => {
    const cliente = await criarClienteApi(request, cnpjNovo());
    const pedido = await criarPedidoApi(request, cliente.cnpj);
    for (let i = 1; i <= 6; i++) await criarProdutoApi(request, `Produto Celular ${i}`, 10, 3);
    await page.goto(`/pedidos/${pedido.codPedido}/editar`);
    await procurarProduto(page, "Produto Celular 6");
    await expect(linhaDoProduto(page, "Produto Celular 6").getByRole("button", { name: "Adicionar" })).toBeVisible();
    expect(await semRolagemHorizontal(page)).toBeLessThanOrEqual(0);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(page.getByText("Total do pedido")).toBeInViewport();
  });

  test("o formulário de cliente cabe na largura", async ({ page }) => {
    await page.goto("/clientes/novo");
    await expect(page.getByRole("button", { name: "Cadastrar cliente" })).toBeInViewport();
    expect(await semRolagemHorizontal(page)).toBeLessThanOrEqual(0);
  });

  test("o detalhe cabe na largura (a tabela rola dentro do cartão)", async ({ page, request }) => {
    const cliente = await criarClienteApi(request, cnpjNovo());
    const pedido = await criarPedidoApi(request, cliente.cnpj);
    const produto = await criarProdutoApi(request, "Caneta Celular", 3, 5);
    await incluirItemApi(request, pedido.codPedido, produto.codProduto, 1);
    await page.goto(`/pedidos/${pedido.codPedido}`);
    await expect(page.getByRole("heading", { name: `Pedido ${pedido.codPedido}` })).toBeVisible();
    expect(await semRolagemHorizontal(page)).toBeLessThanOrEqual(0);
  });
});
