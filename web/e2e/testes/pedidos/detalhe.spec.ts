import { expect, test } from "@playwright/test";
import { cnpjNovo, criarClienteApi, criarPedidoApi, criarProdutoApi, incluirItemApi, mascararCnpj, regiaoItens, reais, totalDoPedido } from "../../support";

// Ver o pedido (/pedidos/[id]) e erros de pedido inexistente.

test.describe("Detalhe do pedido", () => {
  test("pedido inexistente mostra o erro e volta para os pedidos", async ({ page }) => {
    await page.goto("/pedidos/999999");
    await expect(page.getByRole("main").getByRole("alert")).toHaveText("Pedido não encontrado.");
    await page.getByRole("link", { name: "Voltar para pedidos" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("pedido inexistente na edição mostra o mesmo erro e volta para os pedidos", async ({ page }) => {
    await page.goto("/pedidos/999999/editar");
    await expect(page.getByRole("main").getByRole("alert")).toHaveText("Pedido não encontrado.");
    await page.getByRole("link", { name: "Voltar para pedidos" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("id que não é número leva à página não encontrada", async ({ page }) => {
    await page.goto("/pedidos/abc");
    await expect(page.getByRole("heading", { name: "Página não encontrada" })).toBeVisible();
  });

  test("o detalhe mostra CNPJ formatado, data, R$ e itens", async ({ page, request }) => {
    const cnpj = cnpjNovo();
    const cliente = await criarClienteApi(request, cnpj, `Cliente Detalhe ${cnpj.slice(0, 8)}`);
    const produto = await criarProdutoApi(request, `Caneta Detalhe ${cnpj.slice(0, 8)}`, 10.5, 9);
    const pedido = await criarPedidoApi(request, cliente.cnpj);
    await incluirItemApi(request, pedido.codPedido, produto.codProduto, 2);
    const data = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo" }).format(new Date());

    await page.goto(`/pedidos/${pedido.codPedido}`);
    await expect(page.getByRole("heading", { name: `Pedido ${pedido.codPedido}` })).toBeVisible();
    await expect(page.getByText(cliente.nome, { exact: true })).toBeVisible();
    await expect(page.getByText(mascararCnpj(cnpj), { exact: true })).toBeVisible();
    await expect(page.getByText(data, { exact: true })).toBeVisible();
    const linha = regiaoItens(page).getByRole("row", { name: new RegExp(produto.nome) });
    await expect(linha).toContainText(reais(10.5));
    await expect(linha).toContainText(reais(21));
    await expect(totalDoPedido(page)).toHaveText(reais(21));
  });

  test("Editar pedido leva à tela de edição", async ({ page, request }) => {
    const cliente = await criarClienteApi(request);
    const pedido = await criarPedidoApi(request, cliente.cnpj);
    await page.goto(`/pedidos/${pedido.codPedido}`);
    await page.getByRole("link", { name: "Editar pedido" }).click();
    await expect(page).toHaveURL(new RegExp(`/pedidos/${pedido.codPedido}/editar$`));
  });
});
