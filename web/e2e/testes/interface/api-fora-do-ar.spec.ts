import { expect, test } from "@playwright/test";
import { API, cnpjNovo, abrirNovoPedido, cadastrarClienteUI, cadastrarProdutoUI } from "../../support";

// API fora do ar: as requisições para a API são interceptadas e abortadas.
const AVISO = "Não foi possível falar com a API.";

test.describe("API fora do ar", () => {
  test.beforeEach(async ({ page }) => {
    await page.route(`${API}/**`, (rota) => rota.abort());
  });

  test("a lista mostra o aviso quando a API não responde", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(AVISO);
  });

  test("o detalhe mostra o aviso e o link de volta", async ({ page }) => {
    await page.goto("/pedidos/1");
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(AVISO);
    await expect(page.getByRole("link", { name: "Voltar para pedidos" })).toBeVisible();
  });

  test("a tela de edição mostra o aviso", async ({ page }) => {
    await page.goto("/pedidos/1/editar");
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(AVISO);
  });

  test("cadastro de cliente mostra o aviso e mantém os dados digitados", async ({ page }) => {
    await page.goto("/clientes/novo");
    const cnpj = cnpjNovo();
    await cadastrarClienteUI(page, cnpj, "Empresa Offline", "offline@exemplo.com.br");
    await expect(page.getByText(AVISO)).toBeVisible();
    await expect(page.getByLabel("Nome", { exact: true })).toHaveValue("Empresa Offline");
  });

  test("cadastro de produto mostra o aviso", async ({ page }) => {
    await cadastrarProdutoUI(page, "Produto Offline", "1000", "2");
    await expect(page.getByRole("region", { name: /Notifications/ }).getByText(AVISO)).toBeVisible();
    // A lista de entrada de estoque, na mesma tela, avisa por conta própria.
    await expect(page.getByRole("region", { name: "Entrada de estoque" }).getByRole("alert")).toHaveText(AVISO);
  });

  test("abrir pedido mostra o aviso no modal, sem o link de cadastro", async ({ page }) => {
    await abrirNovoPedido(page, cnpjNovo());
    const dialogo = page.getByRole("dialog", { name: "Novo pedido" });
    await expect(dialogo.getByText(AVISO)).toBeVisible();
    await expect(dialogo.getByRole("link", { name: "cadastrar cliente" })).toHaveCount(0);
  });
});
