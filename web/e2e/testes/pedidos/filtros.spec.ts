import { expect, test } from "@playwright/test";
import { abrirPedidos, criarClienteApi, criarPedidoApi, cnpjNovo, diaSP, filtrarPorCliente } from "../../support";
import type { APIRequestContext } from "@playwright/test";

// Consultar pedidos: filtros por data e cliente, período inválido, limpar e estado vazio.
// Cada teste cria o próprio cliente; a busca de cliente é feita pelo nome ou CNPJ únicos.

async function clienteComPedido(request: APIRequestContext) {
  const cnpj = cnpjNovo();
  const cliente = await criarClienteApi(request, cnpj, `Cliente Filtro ${cnpj.slice(0, 8)}`);
  const pedido = await criarPedidoApi(request, cnpj);
  return { cliente, pedido };
}

test.describe("Filtros da lista de pedidos", () => {
  test("filtro de data mostra os pedidos de hoje e esconde os de outro dia", async ({ page, request }) => {
    const { cliente, pedido } = await clienteComPedido(request);
    await abrirPedidos(page);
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
    await abrirPedidos(page);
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

  test("um dígito a mais no ano não apaga a data digitada", async ({ page }) => {
    await abrirPedidos(page);
    for (const rotulo of ["Data inicial", "Data final"]) {
      const campo = page.getByLabel(rotulo);
      // O clique no começo do campo leva ao dia. Daí em diante, o navegador passa sozinho para o mês e o ano.
      await campo.click({ position: { x: 15, y: 20 } });
      await page.keyboard.type("050520261", { delay: 50 });
      await expect(campo).toHaveValue(/^\d{4}-05-05$/);
    }
    await expect(page).toHaveURL(/dataInicio=\d{4}-05-05&dataFim=\d{4}-05-05$/);
  });

  test("busca de cliente acha pelo nome sem acento", async ({ page, request }) => {
    const cnpj = cnpjNovo();
    const cliente = await criarClienteApi(request, cnpj, `Cliente Ação ${cnpj.slice(0, 8)}`);
    await abrirPedidos(page);
    await filtrarPorCliente(page, cliente.nome, `acao ${cnpj.slice(0, 8)}`);
    await expect(page.getByRole("button", { name: new RegExp(`Cliente Ação ${cnpj.slice(0, 8)}`) })).toBeVisible();
  });

  test("busca de cliente acha pelo CNPJ sem pontuação", async ({ page, request }) => {
    const { cliente } = await clienteComPedido(request);
    await abrirPedidos(page);
    await filtrarPorCliente(page, cliente.nome, cliente.cnpj.slice(0, 8));
    await expect(page.getByRole("button", { name: new RegExp(cliente.nome) })).toBeVisible();
  });

  test("busca de cliente sem resultado mostra o aviso", async ({ page }) => {
    await abrirPedidos(page);
    await page.getByRole("button", { name: /^Cliente/ }).click();
    await page.getByRole("combobox", { name: "Buscar em Cliente" }).fill("zzz-nao-existe-zzz");
    await expect(page.getByText("Nenhum cliente encontrado.")).toBeVisible();
  });

  test("Limpar filtros zera data e cliente", async ({ page, request }) => {
    const { cliente } = await clienteComPedido(request);
    await abrirPedidos(page);
    const limpar = page.getByRole("button", { name: "Limpar filtros" });
    await expect(limpar).toBeDisabled();
    await filtrarPorCliente(page, cliente.nome);
    await page.getByLabel("Data inicial").fill(diaSP());
    await expect(limpar).toBeEnabled();
    await limpar.click();
    await expect(page.getByLabel("Data inicial")).toHaveValue("");
    await expect(limpar).toBeDisabled();
  });

  test("o menu e a logo voltam para a lista sem filtro", async ({ page, request }) => {
    const { cliente } = await clienteComPedido(request);
    const menu = page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Pedidos" });
    const logo = page.getByRole("link", { name: "FGV Conhecimento: ir para os pedidos" });
    const semFiltro = async () => {
      await expect(page).toHaveURL(/\/$/);
      await expect(page.getByLabel("Data inicial")).toHaveValue("");
      await expect(page.getByRole("button", { name: /^Cliente Todos os clientes/ })).toBeVisible();
      await expect(page.getByRole("button", { name: "Limpar filtros" })).toBeDisabled();
    };

    // Filtro que já veio no endereço.
    await abrirPedidos(page, `?codCliente=${cliente.codCliente}`);
    await expect(page.getByRole("button", { name: new RegExp(cliente.nome) })).toBeVisible();
    await menu.click();
    await semFiltro();

    // Filtro escolhido na tela.
    await page.getByLabel("Data inicial").fill(diaSP());
    await expect(page).toHaveURL(/dataInicio=/);
    await logo.click();
    await semFiltro();
  });

  test("cliente sem pedidos mostra o estado vazio com o botão Novo pedido", async ({ page, request }) => {
    const cnpj = cnpjNovo();
    const cliente = await criarClienteApi(request, cnpj, `Cliente Vazio ${cnpj.slice(0, 8)}`);
    await abrirPedidos(page);
    await filtrarPorCliente(page, cliente.nome);
    await expect(page.getByText("Nenhum pedido neste filtro. Use Novo pedido para abrir o primeiro.")).toBeVisible();
    await expect(page.getByRole("main").getByRole("button", { name: "Novo pedido" })).toHaveCount(2);
  });
});
