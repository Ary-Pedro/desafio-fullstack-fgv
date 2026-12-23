import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  abrirPedidos,
  campoQuantidade,
  criarPedidoNovo,
  criarClienteApi,
  criarProdutoApi,
  incluirItemApi,
  incluirProduto,
  linhaDoItem,
  linhaDoProduto,
  procurarProduto,
  regiaoItens,
  totalDoPedido,
  reais,
} from "../../support";

// Regressões de avisos, campos de quantidade e preço, foco do teclado e layout.

const avisos = (page: Page) => page.locator("[data-sonner-toast][data-removed='false']");

async function caixa(alvo: Locator) {
  const b = await alvo.boundingBox();
  expect(b).not.toBeNull();
  return b!;
}

test.describe("Regressões: avisos", () => {
  test("um aviso novo substitui o anterior, sem empilhar", async ({ page }) => {
    await page.goto("/produtos/novo");
    for (const nome of ["Aviso Um", "Aviso Dois"]) {
      await page.getByLabel("Nome", { exact: true }).fill(nome);
      await page.getByLabel("Preço (R$)", { exact: true }).fill("100");
      await page.getByLabel("Estoque inicial", { exact: true }).fill("1");
      await page.getByRole("button", { name: "Cadastrar produto" }).click();
      await expect(page.getByLabel("Nome", { exact: true })).toHaveValue("");
    }
    await expect(avisos(page)).toHaveCount(1);
  });

  test("o X de fechar fica dentro da caixa do aviso e fecha", async ({ page }) => {
    await page.goto("/produtos/novo");
    await page.getByLabel("Nome", { exact: true }).fill("Aviso Fechar");
    await page.getByLabel("Preço (R$)", { exact: true }).fill("100");
    await page.getByLabel("Estoque inicial", { exact: true }).fill("1");
    await page.getByRole("button", { name: "Cadastrar produto" }).click();
    const aviso = avisos(page).first();
    const fechar = aviso.locator("[data-close-button]");
    await expect(aviso).toBeVisible();
    await expect(async () => {
      const a = await caixa(aviso);
      const x = await caixa(fechar);
      expect(x.x).toBeGreaterThanOrEqual(a.x);
      expect(x.y).toBeGreaterThanOrEqual(a.y);
      expect(x.x + x.width).toBeLessThanOrEqual(a.x + a.width);
      expect(x.y + x.height).toBeLessThanOrEqual(a.y + a.height);
    }).toPass();
    await fechar.click();
    await expect(avisos(page)).toHaveCount(0);
  });
});

test.describe("Regressões: quantidade e preço", () => {
  test("quantidade vazia e clique em Adicionar não inclui uma unidade", async ({ page, request }) => {
    const pedido = await criarPedidoNovo(request);
    await criarProdutoApi(request, "Regressao Vazio", 5, 4);
    const envios: string[] = [];
    page.on("request", (r) => r.method() === "POST" && r.url().includes("/itens") && envios.push(r.url()));
    await page.goto(`/pedidos/${pedido.codPedido}/editar`);
    await procurarProduto(page, "Regressao Vazio");
    const linha = linhaDoProduto(page, "Regressao Vazio");
    await campoQuantidade(linha, "Regressao Vazio").fill("");
    await linha.getByRole("button", { name: "Adicionar" }).click();
    await page.waitForLoadState("networkidle");
    expect(envios).toHaveLength(0);
    await expect(regiaoItens(page).locator("li")).toHaveCount(0);
  });

  test("produto sem estoque não mostra a dica '1 a 0'", async ({ page, request }) => {
    const pedido = await criarPedidoNovo(request);
    await criarProdutoApi(request, "Regressao Zerado", 5, 0);
    await page.goto(`/pedidos/${pedido.codPedido}/editar`);
    await procurarProduto(page, "Regressao Zerado");
    const linha = linhaDoProduto(page, "Regressao Zerado");
    await expect(linha.getByText("Sem estoque")).toBeVisible();
    await expect(linha.getByText(/1 a 0|Máx\. 0/)).toHaveCount(0);
  });

  test("quantidade grande é digitada com separador de milhar", async ({ page, request }) => {
    const pedido = await criarPedidoNovo(request);
    await criarProdutoApi(request, "Regressao Milhar", 1, 1_000_000);
    await page.goto(`/pedidos/${pedido.codPedido}/editar`);
    await procurarProduto(page, "Regressao Milhar");
    const campo = campoQuantidade(linhaDoProduto(page, "Regressao Milhar"), "Regressao Milhar");
    await campo.fill("100000");
    await expect(campo).toHaveValue("100.000");
    await campo.fill("999999");
    await expect(campo).toHaveValue("100.000");
  });

  test("o preço aceita até 9.999.999,99 sem zerar nem estourar", async ({ page }) => {
    await page.goto("/produtos/novo");
    const preco = page.getByLabel("Preço (R$)", { exact: true });
    await preco.pressSequentially("999999999");
    await expect(preco).toHaveValue("9.999.999,99");
    await preco.pressSequentially("9");
    await expect(preco).not.toHaveValue(/^0,00$/);
    await expect(preco).toHaveValue("9.999.999,99");
  });

  test("o total acompanha quantidade e preço alterados", async ({ page, request }) => {
    const pedido = await criarPedidoNovo(request);
    const produto = await criarProdutoApi(request, "Regressao Total", 10, 9);
    await incluirItemApi(request, pedido.codPedido, produto.codProduto, 1);
    await page.goto(`/pedidos/${pedido.codPedido}/editar`);
    const linha = linhaDoItem(page, "Regressao Total");
    const salvar = linha.getByRole("button", { name: "Salvar" });
    // Sem nada para salvar, o botão aparece apagado.
    await expect(salvar).toHaveCSS("opacity", "0.5");
    await campoQuantidade(linha, "Regressao Total").fill("3");
    await expect(salvar).toHaveCSS("opacity", "1");
    await salvar.click();
    await expect(totalDoPedido(page)).toHaveText(reais(30));
  });
});

test.describe("Regressões: API lenta", () => {
  test("alterar um item enquanto outro é salvo grava os dois", async ({ page, request }) => {
    const pedido = await criarPedidoNovo(request);
    for (const nome of ["Lento A", "Lento B"]) {
      const produto = await criarProdutoApi(request, nome, 10, 9);
      await incluirItemApi(request, pedido.codPedido, produto.codProduto, 1);
    }
    await page.route("**/itens/*", async (rota) => {
      await new Promise((r) => setTimeout(r, 800));
      await rota.continue();
    });
    await page.goto(`/pedidos/${pedido.codPedido}/editar`);
    await campoQuantidade(linhaDoItem(page, "Lento A"), "Lento A").fill("3");
    await campoQuantidade(linhaDoItem(page, "Lento B"), "Lento B").fill("4");
    await page.keyboard.press("Enter");

    await expect(page.getByText("Lento B atualizado.")).toBeVisible();
    await expect(totalDoPedido(page)).toHaveText(reais(70));
    await page.reload();
    await expect(campoQuantidade(linhaDoItem(page, "Lento B"), "Lento B")).toHaveValue("4");
    await expect(campoQuantidade(linhaDoItem(page, "Lento A"), "Lento A")).toHaveValue("3");
  });
});

test.describe("Regressões: foco no teclado", () => {
  test("depois de cadastrar, o foco continua no botão", async ({ page }) => {
    await page.goto("/produtos/novo");
    await page.getByLabel("Nome", { exact: true }).fill("Regressao Foco");
    await page.getByLabel("Preço (R$)", { exact: true }).fill("100");
    await page.getByLabel("Estoque inicial", { exact: true }).fill("1");
    const botao = page.getByRole("button", { name: "Cadastrar produto" });
    await botao.focus();
    await page.keyboard.press("Enter");
    await expect(avisos(page)).toHaveCount(1);
    await expect(botao).toBeFocused();
  });

  test("incluir a última unidade não joga o foco para o início da página", async ({ page, request }) => {
    const pedido = await criarPedidoNovo(request);
    await criarProdutoApi(request, "Regressao Ultima", 5, 1);
    await page.goto(`/pedidos/${pedido.codPedido}/editar`);
    await procurarProduto(page, "Regressao Ultima");
    const linha = linhaDoProduto(page, "Regressao Ultima");
    const botao = linha.getByRole("button", { name: "Adicionar" });
    await botao.focus();
    await page.keyboard.press("Enter");
    await expect(linha.getByText("Sem estoque")).toBeVisible();
    await expect(botao).toBeFocused();
  });
});

test.describe("Regressões: layout e navegação", () => {
  test("a mensagem de erro do campo não desalinha o campo vizinho", async ({ page, request }) => {
    await criarClienteApi(request);
    await abrirPedidos(page);
    const inicio = page.getByLabel("Data inicial");
    const fim = page.getByLabel("Data final");
    await inicio.fill("2026-05-10");
    await fim.fill("2026-05-01");
    await expect(page.getByRole("main").getByText(/data/i).filter({ hasText: /final|inicial/i }).first()).toBeVisible();
    expect(Math.abs((await caixa(inicio)).y - (await caixa(fim)).y)).toBeLessThanOrEqual(1);
  });

  test("a logo leva aos pedidos e o menu marca onde a pessoa está", async ({ page }) => {
    await page.goto("/clientes/novo");
    const menu = page.getByRole("navigation", { name: "Principal" });
    await expect(menu.getByRole("link", { name: "Clientes" })).toHaveAttribute("aria-current", "page");
    await page.getByRole("link", { name: "FGV Conhecimento: ir para os pedidos" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(menu.getByRole("link", { name: "Pedidos" })).toHaveAttribute("aria-current", "page");
  });

  test("a busca de cliente filtra em vez de mostrar a lista inteira", async ({ page, request }) => {
    await criarClienteApi(request, undefined, "Zulmira Regressao");
    await criarClienteApi(request, undefined, "Ágata Regressao");
    await abrirPedidos(page);
    await page.getByRole("button", { name: /^Cliente/ }).click();
    await page.getByRole("combobox", { name: "Buscar em Cliente" }).fill("agata regressao");
    await expect(page.getByRole("option", { name: /Ágata Regressao/ })).toBeVisible();
    await expect(page.getByRole("option", { name: /Zulmira/ })).toHaveCount(0);
  });

  test("um produto recém-incluído aparece nos itens com o estoque atualizado", async ({ page, request }) => {
    const pedido = await criarPedidoNovo(request);
    await criarProdutoApi(request, "Regressao Estoque", 5, 5);
    await page.goto(`/pedidos/${pedido.codPedido}/editar`);
    await incluirProduto(page, "Regressao Estoque", "2");
    await expect(linhaDoProduto(page, "Regressao Estoque").getByText("3 em estoque")).toBeVisible();
    await expect(campoQuantidade(linhaDoItem(page, "Regressao Estoque"), "Regressao Estoque")).toHaveValue("2");
  });
});
