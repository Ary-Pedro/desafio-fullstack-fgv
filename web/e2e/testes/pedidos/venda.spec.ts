import { expect, test } from "@playwright/test";
import {
  CNPJ_JOAO,
  EMAIL_JOAO,
  NOME_JOAO,
  abrirNovoPedido,
  cadastrarClienteUI,
  cadastrarProdutoUI,
  incluirProduto,
  linhaDoProduto,
  procurarProduto,
  mascararCnpj,
  regiaoItens,
  reais,
  totalDoPedido,
} from "../../support";

// Venda. Cria os próprios dados.

const MONITOR = "Monitor 24 polegadas";
const TECLADO = "Teclado USB";

test("venda: cadastra, abre o pedido, inclui itens e confere o detalhe", async ({ page }) => {
  test.slow();
  let urlPedido = "";

  await test.step("cadastra o cliente João pela tela", async () => {
    await cadastrarClienteUI(page, CNPJ_JOAO, NOME_JOAO, EMAIL_JOAO);
    await expect(page.getByText("Cliente cadastrado.")).toBeVisible();
    await expect(page.getByLabel("CNPJ", { exact: true })).toHaveValue("");
  });

  await test.step("cadastra o Monitor com estoque 5", async () => {
    await cadastrarProdutoUI(page, MONITOR, "89990", "5");
    await expect(page.getByText("Produto cadastrado.")).toBeVisible();
  });

  await test.step("cadastra o Teclado USB com estoque 0", async () => {
    await cadastrarProdutoUI(page, TECLADO, "12990", "0");
    await expect(page.getByText("Produto cadastrado.")).toBeVisible();
  });

  await test.step("abre o pedido com o CNPJ do João e vai para a edição", async () => {
    await abrirNovoPedido(page, CNPJ_JOAO);
    await page.waitForURL(/\/pedidos\/\d+\/editar$/);
    urlPedido = new URL(page.url()).pathname;
    await expect(page.getByText("Pedido aberto.")).toBeVisible();
  });

  await test.step("produto com estoque 0 aparece como sem estoque e sem Adicionar ativo", async () => {
    await page.goto(urlPedido);
    await procurarProduto(page, TECLADO);
    const linha = linhaDoProduto(page, TECLADO);
    await expect(linha.getByText("Sem estoque")).toBeVisible();
    await expect(linha.getByRole("button", { name: "Adicionar" })).toBeDisabled();
    await expect(linha.getByLabel(`Quantidade de ${TECLADO}`, { exact: true })).toBeDisabled();
  });

  await test.step("incluir acima do estoque trava no máximo", async () => {
    await page.goto(urlPedido);
    await procurarProduto(page, MONITOR);
    const campo = linhaDoProduto(page, MONITOR).getByLabel(`Quantidade de ${MONITOR}`, { exact: true });
    await campo.fill("6");
    await expect(campo).toHaveValue("5");
    await expect(page.getByText("Máx. 5")).toBeVisible();
  });

  await test.step("inclui 2 monitores; o total e o estoque mudam", async () => {
    await page.goto(urlPedido);
    await incluirProduto(page, MONITOR, "2");
    await expect(page.getByText(`${MONITOR} incluído no pedido.`)).toBeVisible();
    await expect(regiaoItens(page).getByText(`Subtotal ${reais(1799.8)}`)).toBeVisible();
    await expect(totalDoPedido(page)).toHaveText(reais(1799.8));
    await expect(linhaDoProduto(page, MONITOR).getByText("3 em estoque")).toBeVisible();
  });

  await test.step("o detalhe mostra cliente, CNPJ, item e total", async () => {
    await page.goto(urlPedido);
    await page.getByRole("link", { name: "Ver pedido" }).click();
    await expect(page.getByRole("heading", { name: /^Pedido \d+$/ })).toBeVisible();
    await expect(page.getByText(NOME_JOAO, { exact: true })).toBeVisible();
    await expect(page.getByText(mascararCnpj(CNPJ_JOAO), { exact: true })).toBeVisible();
    const linha = regiaoItens(page).getByRole("row", { name: new RegExp(MONITOR) });
    await expect(linha).toContainText("2");
    await expect(linha).toContainText(reais(899.9));
    await expect(linha).toContainText(reais(1799.8));
    await expect(totalDoPedido(page)).toHaveText(reais(1799.8));
  });
});
