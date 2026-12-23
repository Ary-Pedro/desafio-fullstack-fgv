import { expect, test } from "@playwright/test";
import { cadastrarProdutoUI } from "../../support";

// Cadastrar produto (Estoquista, /produtos/novo): sucesso e erros de preço e estoque.

test.describe("Cadastro de produto", () => {
  test("cadastra produto com preço e estoque 0 (aceito) e limpa o formulário", async ({ page }) => {
    await cadastrarProdutoUI(page, "Produto Sucesso", "1000", "0");
    await expect(page.getByText("Produto cadastrado.")).toBeVisible();
    await expect(page.getByLabel("Nome", { exact: true })).toHaveValue("");
  });

  test("preço de 0,01 é aceito", async ({ page }) => {
    await cadastrarProdutoUI(page, "Produto Centavo", "1", "1");
    await expect(page.getByText("Produto cadastrado.")).toBeVisible();
  });

  test("nome vazio mostra o aviso de campo", async ({ page }) => {
    await cadastrarProdutoUI(page, "", "1000", "3");
    await expect(page.getByText("Informe o nome.")).toBeVisible();
  });

  test("nome com 151 caracteres mostra o limite", async ({ page }) => {
    await cadastrarProdutoUI(page, "A".repeat(151), "1000", "3");
    await expect(page.getByText("Nome deve ter até 150 caracteres.")).toBeVisible();
  });

  test("preço vazio mostra o mínimo de R$ 0,01", async ({ page }) => {
    await cadastrarProdutoUI(page, "Produto Sem Preço", "", "3");
    await expect(page.getByText("Preço deve estar entre 0,01 e 9.999.999,99.")).toBeVisible();
  });

  test("preço zero mostra o mínimo de R$ 0,01", async ({ page }) => {
    await cadastrarProdutoUI(page, "Produto Preço Zero", "0", "3");
    await expect(page.getByText("Preço deve estar entre 0,01 e 9.999.999,99.")).toBeVisible();
  });

  test("estoque vazio mostra que deve ser inteiro", async ({ page }) => {
    await cadastrarProdutoUI(page, "Produto Sem Estoque", "1000", "");
    await expect(page.getByText("Estoque deve ser um número inteiro.")).toBeVisible();
  });

  test("estoque -1 mostra que deve ser inteiro", async ({ page }) => {
    await cadastrarProdutoUI(page, "Produto Estoque Negativo", "1000", "-1");
    await expect(page.getByText("Estoque deve ser um número inteiro.")).toBeVisible();
  });

  test("estoque acima de 1.000.000 mostra o limite", async ({ page }) => {
    await cadastrarProdutoUI(page, "Produto Estoque Alto", "1000", "1000001");
    await expect(page.getByText("Estoque deve estar entre 0 e 1.000.000.")).toBeVisible();
  });

  test("campos inválidos não enviam requisição", async ({ page }) => {
    const requisicoes: string[] = [];
    page.on("request", (r) => {
      if (r.method() === "POST" && r.url().includes("/api/produtos")) requisicoes.push(r.url());
    });
    await cadastrarProdutoUI(page, "", "0", "-1");
    await expect(page.getByText("Informe o nome.")).toBeVisible();
    expect(requisicoes).toHaveLength(0);
  });
});
