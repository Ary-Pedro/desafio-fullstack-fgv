import { expect, test } from "@playwright/test";
import { criarClienteApi, criarPedidoApi, criarProdutoApi, incluirItemApi, linhaDoItem, linhaDoProduto, procurarProduto } from "../../support";

// Clique duplo: uma ação gera uma única requisição.

test.describe("Clique duplo", () => {
  test("clique duplo em Adicionar envia uma inclusão só", async ({ page, request }) => {
    const cliente = await criarClienteApi(request);
    const pedido = await criarPedidoApi(request, cliente.cnpj);
    await criarProdutoApi(request, "Teclado Duplo", 100, 5);
    const inclusoes: string[] = [];
    page.on("request", (r) => {
      if (r.method() === "POST" && r.url().includes("/itens")) inclusoes.push(r.url());
    });
    await page.goto(`/pedidos/${pedido.codPedido}/editar`);
    await procurarProduto(page, "Teclado Duplo");
    const linha = linhaDoProduto(page, "Teclado Duplo");
    await linha.getByLabel("Quantidade de Teclado Duplo", { exact: true }).fill("1");
    await linha.getByRole("button", { name: "Adicionar" }).dblclick();
    await expect(page.getByText("Teclado Duplo incluído no pedido.")).toBeVisible();
    await expect(linhaDoItem(page, "Teclado Duplo").getByLabel("Quantidade de Teclado Duplo", { exact: true })).toHaveValue("1");
    await expect(linhaDoProduto(page, "Teclado Duplo").getByText("4 em estoque")).toBeVisible();
    expect(inclusoes).toHaveLength(1);
  });

  test("clique duplo em Remover item envia uma remoção só", async ({ page, request }) => {
    const cliente = await criarClienteApi(request);
    const pedido = await criarPedidoApi(request, cliente.cnpj);
    const produto = await criarProdutoApi(request, "Mouse Duplo", 30, 4);
    await incluirItemApi(request, pedido.codPedido, produto.codProduto, 2);
    const remocoes: string[] = [];
    page.on("request", (r) => {
      if (r.method() === "DELETE") remocoes.push(r.url());
    });
    await page.goto(`/pedidos/${pedido.codPedido}/editar`);
    await page.getByRole("button", { name: "Remover Mouse Duplo" }).click();
    const dialogo = page.getByRole("dialog", { name: "Confirmar remoção" });
    await dialogo.getByRole("button", { name: "Remover item" }).dblclick();
    await expect(page.getByText("Item removido.")).toBeVisible();
    await procurarProduto(page, "Mouse Duplo");
    await expect(linhaDoProduto(page, "Mouse Duplo").getByText("4 em estoque")).toBeVisible();
    expect(remocoes).toHaveLength(1);
  });
});
