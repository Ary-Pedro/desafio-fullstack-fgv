import { expect, test } from "@playwright/test";
import { cnpjNovo, criarClienteApi, criarPedidoApi, criarProdutoApi, incluirItemApi, marcaNova } from "../../support";

test("imprimir o pedido: sai o conteúdo, sem menu, botões nem rodapé", async ({ page, request }) => {
  const cliente = await criarClienteApi(request, cnpjNovo());
  const pedido = await criarPedidoApi(request, cliente.cnpj);
  const produto = await criarProdutoApi(request, `Item Impresso ${marcaNova()}`, 7, 3);
  await incluirItemApi(request, pedido.codPedido, produto.codProduto, 1);
  await page.goto(`/pedidos/${pedido.codPedido}`);
  await expect(page.getByRole("button", { name: "Imprimir" })).toBeVisible();

  await page.emulateMedia({ media: "print" });

  await expect(page.getByText(produto.nome)).toBeVisible();
  await expect(page.getByText(cliente.nome)).toBeVisible();
  await expect(page.getByRole("button", { name: "Imprimir" })).toBeHidden();
  await expect(page.getByRole("link", { name: "Editar pedido" })).toBeHidden();
  await expect(page.locator("header").first()).toBeHidden();
  await expect(page.locator("footer")).toBeHidden();
});
