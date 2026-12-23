import { expect, test } from "@playwright/test";
import {
  abrirPedidos,
  abrirNovoPedido,
  cadastrarClienteUI,
  cadastrarProdutoUI,
  cnpjNovo,
  criarClienteApi,
  criarPedidoApi,
  diaSP,
  filtrarPorCliente,
  incluirProduto,
  mascararCnpj,
  regiaoItens,
  reais,
  totalDoPedido,
} from "../../support";

// Consulta. Cria os próprios dados; as buscas filtram pelo próprio cliente.

const MONITOR = "Monitor Consulta";
const cnpj1 = cnpjNovo();
const cnpj2 = cnpjNovo();
const NOME_1 = `Consulta ${cnpj1.slice(0, 8)}`;
const NOME_2 = `Consulta ${cnpj2.slice(0, 8)}`;

test("consulta: filtra pedidos por cliente e data e abre o detalhe", async ({ page, request }) => {
  test.slow();
  let urlPedido1 = "";
  let codPedido1 = 0;
  let codPedido2 = 0;

  await test.step("cadastra o primeiro cliente", async () => {
    await cadastrarClienteUI(page, cnpj1, NOME_1, "consulta1@exemplo.com.br");
    await expect(page.getByText("Cliente cadastrado.")).toBeVisible();
  });

  await test.step("cadastra o monitor com estoque 5", async () => {
    await cadastrarProdutoUI(page, MONITOR, "89990", "5");
    await expect(page.getByText("Produto cadastrado.")).toBeVisible();
  });

  await test.step("abre o pedido do primeiro cliente", async () => {
    await abrirNovoPedido(page, cnpj1);
    await page.waitForURL(/\/pedidos\/\d+\/editar$/);
    urlPedido1 = new URL(page.url()).pathname;
    codPedido1 = Number(urlPedido1.split("/")[2]);
  });

  await test.step("inclui 1 monitor no pedido (total R$ 899,90)", async () => {
    await page.goto(urlPedido1);
    await incluirProduto(page, MONITOR, "1");
    await expect(page.getByText(`${MONITOR} incluído no pedido.`)).toBeVisible();
    await expect(totalDoPedido(page)).toHaveText(reais(899.9));
  });

  await test.step("cria o pedido do segundo cliente pela API, sem itens", async () => {
    await criarClienteApi(request, cnpj2, NOME_2);
    codPedido2 = (await criarPedidoApi(request, cnpj2)).codPedido;
    expect(codPedido2).toBeGreaterThan(0);
  });

  await test.step("a lista de hoje, filtrada pelo primeiro cliente, mostra o pedido com CNPJ e valor", async () => {
    await abrirPedidos(page);
    await filtrarPorCliente(page, NOME_1);
    await page.getByLabel("Data inicial").fill(diaSP());
    await page.getByLabel("Data final").fill(diaSP());
    const linha = page.locator("tr", { hasText: NOME_1 });
    await expect(linha).toContainText(mascararCnpj(cnpj1));
    await expect(linha).toContainText(reais(899.9));
    await expect(page.getByRole("link", { name: `Pedido ${codPedido1}`, exact: true })).toBeVisible();
  });

  await test.step("filtrar pelo segundo cliente esconde o pedido do primeiro", async () => {
    await abrirPedidos(page);
    await filtrarPorCliente(page, NOME_2);
    await expect(page.getByRole("link", { name: `Pedido ${codPedido2}`, exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: `Pedido ${codPedido1}`, exact: true })).toHaveCount(0);
  });

  await test.step("Limpar filtros mostra os dois pedidos de novo", async () => {
    await abrirPedidos(page);
    await filtrarPorCliente(page, NOME_2);
    await page.getByRole("button", { name: "Limpar filtros" }).click();
    await expect(page.getByRole("link", { name: `Pedido ${codPedido1}`, exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: `Pedido ${codPedido2}`, exact: true })).toBeVisible();
  });

  await test.step("data passada fica vazia para o primeiro cliente", async () => {
    await abrirPedidos(page);
    await filtrarPorCliente(page, NOME_1);
    await page.getByLabel("Data inicial").fill("2001-01-01");
    await page.getByLabel("Data final").fill("2001-01-01");
    await expect(page.getByText("Nenhum pedido neste filtro.")).toBeVisible();
  });

  await test.step("o detalhe do pedido mostra o monitor e o total", async () => {
    await page.goto(`/pedidos/${codPedido1}`);
    await expect(page.getByText(NOME_1, { exact: true })).toBeVisible();
    await expect(page.getByText(mascararCnpj(cnpj1), { exact: true })).toBeVisible();
    const linha = regiaoItens(page).getByRole("row", { name: new RegExp(MONITOR) });
    await expect(linha).toContainText(reais(899.9));
    await expect(totalDoPedido(page)).toHaveText(reais(899.9));
  });
});
