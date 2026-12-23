import { expect, test } from "@playwright/test";
import { criarClienteApi, criarPedidoApi, cnpjNovo, diaSP, filtrarPorCliente } from "../../support";
import type { APIRequestContext } from "@playwright/test";

// Consultar pedidos: filtros por data e cliente, período inválido, limpar e estado vazio.
// Cada teste cria o próprio cliente; a busca de cliente é feita pelo nome ou CNPJ únicos.

async function clienteComPedido(request: APIRequestContext) {
  const cnpj = cnpjNovo();
  const cliente = await criarClienteApi(request, cnpj, `Cliente Filtro ${cnpj.slice(-4)}`);
  const pedido = await criarPedidoApi(request, cnpj);
  return { cliente, pedido };
}

test.describe("Filtros da lista de pedidos", () => {
  test("filtro de data mostra os pedidos de hoje e esconde os de outro dia", async ({ page, request }) => {
    const { cliente, pedido } = await clienteComPedido(request);
    await page.goto("/");
    await filtrarPorCliente(page, cliente.nome);
    await page.getByLabel("Data inicial").fill(diaSP());
    await page.getByLabel("Data final").fill(diaSP());
    await expect(page.getByRole("link", { name: `Pedido ${pedido.codPedido}`, exact: true })).toBeVisible();
    await page.getByLabel("Data inicial").fill(diaSP(-1));
    await page.getByLabel("Data final").fill(diaSP(-1));
    await expect(page.getByText("Nenhum pedido neste filtro.")).toBeVisible();
  });

  test("período inválido mostra o erro e não lista pedidos", async ({ page, request }) => {
    const { cliente, pedido } = await clienteComPedido(request);
    await page.goto("/");
    await filtrarPorCliente(page, cliente.nome);
    await page.getByLabel("Data inicial").fill(diaSP());
    await page.getByLabel("Data final").fill(diaSP(-1));
    await expect(page.getByText("Data inicial maior que a data final.")).toBeVisible();
    await expect(page.getByText("Nenhum pedido neste filtro.")).toBeHidden();
    await expect(page.getByRole("link", { name: `Pedido ${pedido.codPedido}`, exact: true })).toHaveCount(0);
    await page.getByLabel("Data final").fill(diaSP());
    await expect(page.getByText("Data inicial maior que a data final.")).toBeHidden();
    await expect(page.getByRole("link", { name: `Pedido ${pedido.codPedido}`, exact: true })).toBeVisible();
  });

  test("busca de cliente acha pelo nome sem acento", async ({ page, request }) => {
    const cnpj = cnpjNovo();
    const cliente = await criarClienteApi(request, cnpj, `Cliente Ação ${cnpj.slice(-4)}`);
    await page.goto("/");
    await filtrarPorCliente(page, cliente.nome, `acao ${cnpj.slice(-4)}`);
    await expect(page.getByRole("button", { name: new RegExp(`Cliente Ação ${cnpj.slice(-4)}`) })).toBeVisible();
  });

  test("busca de cliente acha pelo CNPJ sem pontuação", async ({ page, request }) => {
    const { cliente } = await clienteComPedido(request);
    await page.goto("/");
    await filtrarPorCliente(page, cliente.nome, cliente.cnpj.slice(0, 8));
    await expect(page.getByRole("button", { name: new RegExp(cliente.nome) })).toBeVisible();
  });

  test("busca de cliente sem resultado mostra o aviso", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /^Cliente/ }).click();
    await page.getByRole("combobox", { name: "Buscar em Cliente" }).fill("zzz-nao-existe-zzz");
    await expect(page.getByText("Nenhum cliente encontrado.")).toBeVisible();
  });

  test("Limpar filtros zera data e cliente", async ({ page, request }) => {
    const { cliente } = await clienteComPedido(request);
    await page.goto("/");
    const limpar = page.getByRole("button", { name: "Limpar filtros" });
    await expect(limpar).toBeDisabled();
    await filtrarPorCliente(page, cliente.nome);
    await page.getByLabel("Data inicial").fill(diaSP());
    await expect(limpar).toBeEnabled();
    await limpar.click();
    await expect(page.getByLabel("Data inicial")).toHaveValue("");
    await expect(limpar).toBeDisabled();
  });

  test("cliente sem pedidos mostra o estado vazio com o botão Novo pedido", async ({ page, request }) => {
    const cnpj = cnpjNovo();
    const cliente = await criarClienteApi(request, cnpj, `Cliente Vazio ${cnpj.slice(-4)}`);
    await page.goto("/");
    await filtrarPorCliente(page, cliente.nome);
    await expect(page.getByText("Nenhum pedido neste filtro. Use Novo pedido para abrir o primeiro.")).toBeVisible();
    await expect(page.getByRole("main").getByRole("button", { name: "Novo pedido" })).toHaveCount(2);
  });
});
