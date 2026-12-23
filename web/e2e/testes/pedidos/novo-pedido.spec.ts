import { expect, test } from "@playwright/test";
import { abrirPedidos, CNPJ_NAO_CADASTRADO, abrirNovoPedido, cnpjNovo, criarClienteApi } from "../../support";

// Abrir pedido (Vendedor, /): CNPJ inválido, não cadastrado (leva ao cadastro de cliente) e sucesso.

test.describe("Abrir pedido", () => {
  test("CNPJ inválido mostra o erro no modal e não cria pedido", async ({ page }) => {
    const requisicoes: string[] = [];
    page.on("request", (r) => {
      if (r.method() === "POST" && r.url().endsWith("/api/pedidos")) requisicoes.push(r.url());
    });
    await abrirNovoPedido(page, "11222333000180");
    await expect(page.getByRole("dialog", { name: "Novo pedido" }).getByText("CNPJ inválido.")).toBeVisible();
    expect(requisicoes).toHaveLength(0);
  });

  test("CNPJ não cadastrado mostra a mensagem e leva ao cadastro de cliente", async ({ page }) => {
    await abrirNovoPedido(page, CNPJ_NAO_CADASTRADO);
    const dialogo = page.getByRole("dialog", { name: "Novo pedido" });
    await expect(dialogo.getByText("Cliente não cadastrado para este CNPJ.")).toBeVisible();
    await dialogo.getByRole("link", { name: "cadastrar cliente" }).click();
    await expect(page).toHaveURL(/\/clientes\/novo$/);
  });

  test("CNPJ cadastrado abre o pedido e vai para a edição", async ({ page, request }) => {
    const cliente = await criarClienteApi(request, cnpjNovo());
    await abrirNovoPedido(page, cliente.cnpj);
    await page.waitForURL(/\/pedidos\/\d+\/editar$/);
    await expect(page.getByText("Pedido aberto.")).toBeVisible();
    await expect(page.getByText("Nenhum item. Escolha um produto abaixo para incluir.")).toBeVisible();
  });

  test("Cancelar fecha o modal sem criar pedido", async ({ page }) => {
    await abrirPedidos(page);
    await page.getByRole("main").getByRole("button", { name: "Novo pedido" }).first().click();
    const dialogo = page.getByRole("dialog", { name: "Novo pedido" });
    await expect(dialogo).toBeVisible();
    await dialogo.getByRole("button", { name: "Cancelar" }).click();
    await expect(dialogo).toBeHidden();
  });
});
