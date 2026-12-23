import { expect, test } from "@playwright/test";
import { abrirPedidos, cnpjNovo, criarClienteApi, criarPedidoApi, filtrarPorCliente } from "../../support";

// Paginação: 21 pedidos de um cliente, 20 por página.

test("a lista pagina de 20 em 20 e o filtro de cliente continua", async ({ page, request }) => {
  const cnpj = cnpjNovo();
  const cliente = await criarClienteApi(request, cnpj, `Cliente Paginado ${cnpj.slice(0, 8)}`);
  for (let i = 0; i < 21; i++) await criarPedidoApi(request, cnpj);

  await abrirPedidos(page);
  await filtrarPorCliente(page, cliente.nome);
  await expect(page.getByText("Página 1 de 2 · 21 pedidos")).toBeVisible();
  await expect(page.getByRole("button", { name: "Anterior" })).toBeDisabled();
  await expect(page.locator("tbody tr")).toHaveCount(20);

  await page.getByRole("button", { name: "Próxima" }).click();
  await expect(page.getByText("Página 2 de 2 · 21 pedidos")).toBeVisible();
  await expect(page.getByRole("button", { name: "Próxima" })).toBeDisabled();
  await expect(page.locator("tbody tr")).toHaveCount(1);

  await page.getByRole("button", { name: "Anterior" }).click();
  await expect(page.getByText("Página 1 de 2 · 21 pedidos")).toBeVisible();
});
