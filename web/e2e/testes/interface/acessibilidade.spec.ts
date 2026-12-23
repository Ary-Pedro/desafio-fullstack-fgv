import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { abrirPedidos, API, cnpjNovo, criarClienteApi, criarPedidoApi, criarProdutoApi, incluirItemApi, procurarProduto, totalDoPedido, marcaNova } from "../../support";

// Verificação automática (WCAG 2.2 AA) em cada tela e os recursos de teclado e leitor de tela.

async function semViolacoes(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.help} (${v.nodes[0].target.join(" ")})`)).toEqual([]);
}

async function pedidoComItem(request: Parameters<typeof criarClienteApi>[0]) {
  const nome = `Caneta Acessível ${marcaNova()}`;
  const cliente = await criarClienteApi(request, cnpjNovo());
  const pedido = await criarPedidoApi(request, cliente.cnpj);
  const produto = await criarProdutoApi(request, nome, 4, 10);
  await incluirItemApi(request, pedido.codPedido, produto.codProduto, 1);
  return { codPedido: pedido.codPedido, nome };
}

test.describe("Acessibilidade", () => {
  test("lista, filtro de cliente e janela de novo pedido sem violações", async ({ page, request }) => {
    await pedidoComItem(request);
    await abrirPedidos(page);
    await expect(page.getByRole("table")).toBeVisible();
    await semViolacoes(page);

    await page.getByRole("button", { name: /^Cliente/ }).click();
    await semViolacoes(page);
    await page.keyboard.press("Escape");

    await page.getByRole("main").getByRole("button", { name: "Novo pedido" }).first().click();
    await expect(page.getByRole("dialog", { name: "Novo pedido" })).toBeVisible();
    await semViolacoes(page);
  });

  test("edição, confirmação de remoção e detalhe sem violações", async ({ page, request }) => {
    const { codPedido, nome } = await pedidoComItem(request);
    await page.goto(`/pedidos/${codPedido}/editar`);
    await procurarProduto(page, nome);
    await semViolacoes(page);

    await page.getByRole("button", { name: `Remover ${nome}` }).click();
    await semViolacoes(page);

    await page.goto(`/pedidos/${codPedido}`);
    await expect(page.getByRole("heading", { name: `Pedido ${codPedido}` })).toBeVisible();
    await semViolacoes(page);
  });

  for (const rota of ["/clientes/novo", "/produtos/novo"]) {
    test(`${rota} sem violações, também com os erros do formulário`, async ({ page }) => {
      await page.goto(rota);
      await semViolacoes(page);
      await page.getByRole("button", { name: /^Cadastrar/ }).click();
      await expect(page.getByRole("textbox", { name: "Nome" })).toHaveAttribute("aria-invalid", "true");
      await semViolacoes(page);
    });
  }

  test("a página do Swagger sem violações, com uma rota de envio aberta", async ({ page }) => {
    await page.goto(`${API}/swagger/index.html`);
    await page.getByRole("button", { name: /^post .*\/api\/clientes/i }).first().click();
    await expect(page.getByRole("textbox", { name: "Corpo da requisição" })).toBeVisible();
    // A estrutura da página é do Swagger UI: valem os critérios da WCAG, sem as recomendações extras.
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.help} (${v.nodes[0].target.join(" ")})`)).toEqual([]);
  });

  test("o primeiro Tab oferece pular para o conteúdo", async ({ page }) => {
    await abrirPedidos(page);
    await page.keyboard.press("Tab");
    const atalho = page.getByRole("link", { name: "Pular para o conteúdo" });
    await expect(atalho).toBeFocused();
    await expect(atalho).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();
  });

  test("o total do pedido é anunciado quando muda", async ({ page, request }) => {
    const { codPedido } = await pedidoComItem(request);
    await page.goto(`/pedidos/${codPedido}/editar`);
    await expect(totalDoPedido(page)).toBeVisible();
    const regiao = page.locator("[aria-live='polite']").filter({ hasText: "Total do pedido" });
    await expect(regiao).toHaveAttribute("aria-atomic", "true");
  });

  test("a janela fecha ao clicar fora, sem criar pedido", async ({ page }) => {
    await abrirPedidos(page);
    await page.getByRole("main").getByRole("button", { name: "Novo pedido" }).first().click();
    const dialogo = page.getByRole("dialog", { name: "Novo pedido" });
    await expect(dialogo).toBeVisible();
    await page.mouse.click(5, 5);
    await expect(dialogo).toBeHidden();
  });
});
