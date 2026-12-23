import { expect, test } from "@playwright/test";
import {
  criarClienteApi,
  criarPedidoApi,
  criarProdutoApi,
  incluirItemApi,
  linhaDoItem,
  linhaDoProduto,
  procurarProduto,
  regiaoItens,
  reais,
  totalDoPedido,
} from "../../support";

// Ajuste de itens. Cria os próprios dados: pedido com 2 monitores, estoque do monitor em 3.

const MONITOR = "Monitor Ajuste";

test("ajuste de itens: altera quantidade e preço, recusa e remove", async ({ page, request }) => {
  test.slow();
  const cliente = await criarClienteApi(request);
  const produto = await criarProdutoApi(request, MONITOR, 899.9, 5);
  const pedido = await criarPedidoApi(request, cliente.cnpj);
  await incluirItemApi(request, pedido.codPedido, produto.codProduto, 2);
  const urlEditar = `/pedidos/${pedido.codPedido}/editar`;

  await test.step("alterar a quantidade de 2 para 3 atualiza total e estoque", async () => {
    await page.goto(urlEditar);
    const linha = linhaDoItem(page, MONITOR);
    await linha.getByLabel(`Quantidade de ${MONITOR}`, { exact: true }).fill("3");
    await linha.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText(`${MONITOR} atualizado.`)).toBeVisible();
    await expect(totalDoPedido(page)).toHaveText(reais(2699.7));
    await procurarProduto(page, MONITOR);
    await expect(linhaDoProduto(page, MONITOR).getByText("2 em estoque")).toBeVisible();
  });

  await test.step("quantidade acima do disponível trava no máximo (3 + 2 = 5)", async () => {
    await page.goto(urlEditar);
    const campo = linhaDoItem(page, MONITOR).getByLabel(`Quantidade de ${MONITOR}`, { exact: true });
    await campo.fill("9");
    await expect(campo).toHaveValue("5");
    await expect(page.getByText("Máx. 5")).toBeVisible();
  });

  await test.step("alterar o preço recalcula o total", async () => {
    await page.goto(urlEditar);
    const linha = linhaDoItem(page, MONITOR);
    await linha.getByLabel(`Preço unitário de ${MONITOR}`, { exact: true }).fill("79990");
    await linha.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText(`${MONITOR} atualizado.`)).toBeVisible();
    await expect(totalDoPedido(page)).toHaveText(reais(2399.7));
  });

  await test.step("preço zero é recusado na tela e o total não muda", async () => {
    await page.goto(urlEditar);
    const linha = linhaDoItem(page, MONITOR);
    const requisicoes: string[] = [];
    page.on("request", (r) => {
      if (r.method() === "PUT") requisicoes.push(r.url());
    });
    await linha.getByLabel(`Preço unitário de ${MONITOR}`, { exact: true }).fill("0");
    await linha.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Preço deve estar entre 0,01 e 9.999.999,99.")).toBeVisible();
    await expect(totalDoPedido(page)).toHaveText(reais(2399.7));
    expect(requisicoes).toHaveLength(0);
  });

  await test.step("remover pede confirmação; Cancelar mantém o item", async () => {
    await page.goto(urlEditar);
    const requisicoes: string[] = [];
    page.on("request", (r) => {
      if (r.method() === "DELETE") requisicoes.push(r.url());
    });
    await page.getByRole("button", { name: `Remover ${MONITOR}` }).click();
    const dialogo = page.getByRole("dialog", { name: "Confirmar remoção" });
    await expect(dialogo).toBeVisible();
    await expect(dialogo.getByText("O estoque volta para o produto.")).toBeVisible();
    await dialogo.getByRole("button", { name: "Cancelar" }).click();
    await expect(dialogo).toBeHidden();
    await expect(linhaDoItem(page, MONITOR)).toBeVisible();
    expect(requisicoes).toHaveLength(0);
  });

  await test.step("remover confirmado devolve o estoque e zera o total", async () => {
    await page.goto(urlEditar);
    await page.getByRole("button", { name: `Remover ${MONITOR}` }).click();
    await page.getByRole("dialog", { name: "Confirmar remoção" }).getByRole("button", { name: "Remover item" }).click();
    await expect(page.getByText("Item removido.")).toBeVisible();
    await expect(regiaoItens(page).getByText("Nenhum item. Escolha um produto abaixo para incluir.")).toBeVisible();
    await expect(totalDoPedido(page)).toHaveText(reais(0));
    await procurarProduto(page, MONITOR);
    await expect(linhaDoProduto(page, MONITOR).getByText("5 em estoque")).toBeVisible();
  });
});
