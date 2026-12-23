import { expect, test } from "@playwright/test";
import {
  criarClienteApi,
  criarPedidoApi,
  criarProdutoApi,
  incluirItemApi,
  incluirProduto,
  linhaDoItem,
  linhaDoProduto,
  procurarProduto,
  regiaoItens,
  reais,
  totalDoPedido,
} from "../../support";

// Incluir e alterar item (recusas e limites). Cada teste cria o próprio pedido e produtos pela API.

test.describe("Itens do pedido, recusas e limites", () => {
  test("quantidade 0 não envia e volta para 1", async ({ page, request }) => {
    const cliente = await criarClienteApi(request);
    const pedido = await criarPedidoApi(request, cliente.cnpj);
    await criarProdutoApi(request, "Caneta Zero", 5, 4);
    const requisicoes: string[] = [];
    page.on("request", (r) => {
      if (r.method() === "POST" && r.url().includes("/itens")) requisicoes.push(r.url());
    });
    await page.goto(`/pedidos/${pedido.codPedido}/editar`);
    await procurarProduto(page, "Caneta Zero");
    const linha = linhaDoProduto(page, "Caneta Zero");
    await linha.getByLabel("Quantidade de Caneta Zero", { exact: true }).fill("0");
    await linha.getByRole("button", { name: "Adicionar" }).click();
    await expect(linha.getByLabel("Quantidade de Caneta Zero", { exact: true })).toHaveValue("1");
    expect(requisicoes).toHaveLength(0);
  });

  test("produto repetido no pedido é recusado com 409", async ({ page, request }) => {
    const cliente = await criarClienteApi(request);
    const pedido = await criarPedidoApi(request, cliente.cnpj);
    await criarProdutoApi(request, "Caneta Repetida", 5, 10);
    await page.goto(`/pedidos/${pedido.codPedido}/editar`);
    await incluirProduto(page, "Caneta Repetida", "1");
    await expect(page.getByText("Caneta Repetida incluído no pedido.")).toBeVisible();
    await incluirProduto(page, "Caneta Repetida", "1");
    await expect(page.getByText("Produto já está no pedido. Altere a quantidade.")).toBeVisible();
    await expect(regiaoItens(page).locator("li")).toHaveCount(1);
    await expect(linhaDoItem(page, "Caneta Repetida").getByLabel("Quantidade de Caneta Repetida", { exact: true })).toHaveValue("1");
  });

  test("total continua visível ao rolar a tela de edição", async ({ page, request }) => {
    const cliente = await criarClienteApi(request);
    const pedido = await criarPedidoApi(request, cliente.cnpj);
    for (let i = 1; i <= 12; i++) await criarProdutoApi(request, `Produto Rolagem ${i}`, 10, 3);
    await page.goto(`/pedidos/${pedido.codPedido}/editar`);
    await procurarProduto(page, "Produto Rolagem 12");
    await expect(linhaDoProduto(page, "Produto Rolagem 12")).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(page.getByText("Total do pedido")).toBeInViewport();
  });

  test("alterar quantidade acima do disponível trava no máximo", async ({ page, request }) => {
    const cliente = await criarClienteApi(request);
    const pedido = await criarPedidoApi(request, cliente.cnpj);
    const produto = await criarProdutoApi(request, "Caneta Limite", 3, 5);
    await incluirItemApi(request, pedido.codPedido, produto.codProduto, 2);
    await page.goto(`/pedidos/${pedido.codPedido}/editar`);
    const campo = linhaDoItem(page, "Caneta Limite").getByLabel("Quantidade de Caneta Limite", { exact: true });
    await campo.fill("9");
    await expect(campo).toHaveValue("5");
    await expect(page.getByText("Máx. 5")).toBeVisible();
  });

  test("quantidade alterada e salva mostra o novo subtotal e o total", async ({ page, request }) => {
    const cliente = await criarClienteApi(request);
    const pedido = await criarPedidoApi(request, cliente.cnpj);
    const produto = await criarProdutoApi(request, "Caneta Subtotal", 2.5, 10);
    await incluirItemApi(request, pedido.codPedido, produto.codProduto, 1);
    await page.goto(`/pedidos/${pedido.codPedido}/editar`);
    const linha = linhaDoItem(page, "Caneta Subtotal");
    await linha.getByLabel("Quantidade de Caneta Subtotal", { exact: true }).fill("4");
    await linha.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Caneta Subtotal atualizado.")).toBeVisible();
    await expect(regiaoItens(page).getByText(`Subtotal ${reais(10)}`)).toBeVisible();
    await expect(totalDoPedido(page)).toHaveText(reais(10));
  });
});
