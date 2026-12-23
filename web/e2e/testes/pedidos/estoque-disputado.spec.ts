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
} from "../../support";

// Estoque disputado: duas telas abertas ao mesmo tempo. A segunda recebe o 409 da API.

test.describe("Estoque disputado", () => {
  test("a segunda tela recebe 409 ao incluir a última unidade e não grava o item", async ({ page, request }) => {
    const clienteA = await criarClienteApi(request);
    const clienteB = await criarClienteApi(request);
    const pedidoA = await criarPedidoApi(request, clienteA.cnpj);
    const pedidoB = await criarPedidoApi(request, clienteB.cnpj);
    await criarProdutoApi(request, "Mouse Disputado", 50, 1);

    await page.goto(`/pedidos/${pedidoA.codPedido}/editar`);
    await procurarProduto(page, "Mouse Disputado");
    await expect(linhaDoProduto(page, "Mouse Disputado").getByText("1 em estoque")).toBeVisible();

    const outra = await page.context().newPage();
    await outra.goto(`/pedidos/${pedidoB.codPedido}/editar`);
    await incluirProduto(outra, "Mouse Disputado", "1");
    await expect(outra.getByText("Mouse Disputado incluído no pedido.")).toBeVisible();

    // A primeira tela ainda mostra 1 em estoque: a API é quem decide.
    await incluirProduto(page, "Mouse Disputado", "1");
    await expect(page.getByText("Estoque insuficiente para Mouse Disputado: disponível 0.")).toBeVisible();
    await expect(regiaoItens(page).getByText("Nenhum item. Escolha um produto abaixo para incluir.")).toBeVisible();

    await page.reload();
    await procurarProduto(page, "Mouse Disputado");
    await expect(linhaDoProduto(page, "Mouse Disputado").getByText("Sem estoque")).toBeVisible();
  });

  test("alterar acima do estoque disputado mostra 409 e volta ao valor salvo", async ({ page, request }) => {
    const cliente = await criarClienteApi(request);
    const pedido = await criarPedidoApi(request, cliente.cnpj);
    const produto = await criarProdutoApi(request, "Teclado Disputado", 80, 3);
    await incluirItemApi(request, pedido.codPedido, produto.codProduto, 1);

    await page.goto(`/pedidos/${pedido.codPedido}/editar`);
    await expect(linhaDoItem(page, "Teclado Disputado")).toBeVisible();

    // Outro pedido leva as 2 unidades que sobravam: a tela aberta ainda acha que há estoque.
    const outroPedido = await criarPedidoApi(request, (await criarClienteApi(request)).cnpj);
    await incluirItemApi(request, outroPedido.codPedido, produto.codProduto, 2);

    // A primeira tela, ainda com 1 salvo, tenta 2.
    const linha = linhaDoItem(page, "Teclado Disputado");
    const campo = linha.getByLabel("Quantidade de Teclado Disputado", { exact: true });
    await campo.fill("2");
    await linha.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Estoque insuficiente para Teclado Disputado: disponível 0.")).toBeVisible();
    await expect(campo).toHaveValue("1");
  });
});
