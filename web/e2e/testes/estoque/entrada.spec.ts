import { expect, test } from "@playwright/test";
import {
  criarPedidoNovo,
  criarProdutoApi,
  estoqueApi,
  incluirProduto,
  linhaDoItem,
  linhaDoProduto,
  procurarProduto,
  marcaNova,
} from "../../support";

// Entrada de estoque: repor um produto e voltar a vendê-lo.

const unico = (nome: string) => `${nome} ${marcaNova()}`;

test.describe("Entrada de estoque", () => {
  test("produto sem estoque: do pedido à reposição e de volta à venda", async ({ page, request }) => {
    const pedido = await criarPedidoNovo(request);
    const produto = await criarProdutoApi(request, unico("Teclado Reposto"), 150, 0);

    await test.step("o pedido oferece o atalho para a entrada", async () => {
      await page.goto(`/pedidos/${pedido.codPedido}/editar`);
      await procurarProduto(page, produto.nome);
      await page.getByRole("link", { name: `Dar entrada de ${produto.nome}` }).click();
      await expect(page).toHaveURL(/\/produtos\/novo\?busca=/);
    });

    await test.step("a tela de produtos abre filtrada e registra a entrada", async () => {
      const estoque = page.getByRole("region", { name: "Entrada de estoque" });
      await expect(estoque.getByRole("searchbox", { name: "Buscar produto" })).toHaveValue(produto.nome);
      await estoque.getByLabel(`Unidades a dar entrada em ${produto.nome}`).fill("4");
      await estoque.getByRole("button", { name: "Dar entrada" }).click();
      await expect(page.getByText(`Entrada registrada em ${produto.nome}.`)).toBeVisible();
      await expect(estoque.getByText("4 em estoque")).toBeVisible();
    });

    await test.step("o produto passa a poder ser incluído", async () => {
      await page.goto(`/pedidos/${pedido.codPedido}/editar`);
      await incluirProduto(page, produto.nome, "3");
      await expect(linhaDoItem(page, produto.nome)).toBeVisible();
      await expect(linhaDoProduto(page, produto.nome).getByText("1 em estoque")).toBeVisible();
      expect(await estoqueApi(request, produto)).toBe(1);
    });
  });

  test("entrada acima do máximo é recusada e o estoque não muda", async ({ page, request }) => {
    const produto = await criarProdutoApi(request, unico("Estoque Cheio"), 1, 999_999);
    await page.goto(`/produtos/novo?busca=${encodeURIComponent(produto.nome)}`);
    const campo = page.getByLabel(`Unidades a dar entrada em ${produto.nome}`);
    await campo.fill("2");
    await campo.press("Enter");
    await expect(page.getByText("O estoque passaria do máximo de 1.000.000 unidades.")).toBeVisible();
    await expect(campo).toHaveValue("2");
    expect(await estoqueApi(request, produto)).toBe(999_999);
  });

  test("a lista de entrada tem páginas, e registrar na segunda não volta para a primeira", async ({ page, request }) => {
    const grupo = unico("Página Entrada");
    for (let i = 1; i <= 12; i++) await criarProdutoApi(request, `${grupo} ${String(i).padStart(2, "0")}`, 1, 1);
    await page.goto(`/produtos/novo?busca=${encodeURIComponent(grupo)}`);
    const estoque = page.getByRole("region", { name: "Entrada de estoque" });
    await expect(estoque.getByText("Página 1 de 2 · 12 produtos")).toBeVisible();
    await expect(estoque.locator("li")).toHaveCount(10);

    await estoque.getByRole("button", { name: "Próxima" }).click();
    await expect(estoque.locator("li")).toHaveCount(2);
    const ultimo = estoque.locator("li").filter({ hasText: `${grupo} 12` });
    await ultimo.getByLabel(`Unidades a dar entrada em ${grupo} 12`).fill("5");
    await ultimo.getByRole("button", { name: "Dar entrada" }).click();
    await expect(ultimo.getByText("6 em estoque")).toBeVisible();
    await expect(estoque.getByText("Página 2 de 2 · 12 produtos")).toBeVisible();

    await estoque.getByRole("button", { name: "Anterior" }).click();
    await expect(estoque.getByText("Página 1 de 2 · 12 produtos")).toBeVisible();
    await expect(estoque.locator("li")).toHaveCount(10);
  });

  test("o produto recém-cadastrado aparece na lista de entrada", async ({ page }) => {
    const nome = unico("Recem Cadastrado");
    await page.goto("/produtos/novo");
    await page.getByRole("searchbox", { name: "Buscar produto" }).fill(nome);
    await expect(page.getByText("Nenhum produto encontrado.")).toBeVisible();
    await page.getByLabel("Nome", { exact: true }).fill(nome);
    await page.getByLabel("Preço (R$)", { exact: true }).fill("500");
    await page.getByLabel("Estoque inicial", { exact: true }).fill("2");
    await page.getByRole("button", { name: "Cadastrar produto" }).click();
    await expect(page.getByLabel(`Unidades a dar entrada em ${nome}`)).toBeVisible();
  });
});
