import { expect, test } from "@playwright/test";
import { abrirPedidos, cnpjNovo, criarClienteApi, criarPedidoApi, criarProdutoApi, incluirItemApi, linhaDoItem, linhaDoProduto, procurarProduto } from "../../support";

// Teclado: as telas se usam só com Tab, Enter, Espaço e Esc.

test.describe("Teclado", () => {
  test("Enter abre o Novo pedido e Esc fecha sem criar pedido", async ({ page }) => {
    await abrirPedidos(page);
    await page.getByRole("main").getByRole("button", { name: "Novo pedido" }).first().focus();
    await page.keyboard.press("Enter");
    const dialogo = page.getByRole("dialog", { name: "Novo pedido" });
    await expect(dialogo).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialogo).toBeHidden();
  });

  test("abre o pedido só com teclado (CNPJ e Enter)", async ({ page, request }) => {
    const cliente = await criarClienteApi(request, cnpjNovo());
    await abrirPedidos(page);
    await page.getByRole("main").getByRole("button", { name: "Novo pedido" }).first().focus();
    await page.keyboard.press("Enter");
    await page.getByLabel("CNPJ do cliente").focus();
    await page.keyboard.type(cliente.cnpj);
    await page.keyboard.press("Enter");
    await page.waitForURL(/\/pedidos\/\d+\/editar$/);
  });

  test("Enter no campo de quantidade inclui o item", async ({ page, request }) => {
    const cliente = await criarClienteApi(request, cnpjNovo());
    const pedido = await criarPedidoApi(request, cliente.cnpj);
    await criarProdutoApi(request, "Caneta Teclado", 4, 10);
    await page.goto(`/pedidos/${pedido.codPedido}/editar`);
    await procurarProduto(page, "Caneta Teclado");
    const campo = linhaDoProduto(page, "Caneta Teclado").getByLabel("Quantidade de Caneta Teclado", { exact: true });
    await campo.fill("2");
    await campo.press("Enter");
    await expect(page.getByText("Caneta Teclado incluído no pedido.")).toBeVisible();
    await expect(linhaDoItem(page, "Caneta Teclado")).toBeVisible();
  });

  test("Esc cancela a remoção e o item continua", async ({ page, request }) => {
    const cliente = await criarClienteApi(request, cnpjNovo());
    const pedido = await criarPedidoApi(request, cliente.cnpj);
    const produto = await criarProdutoApi(request, "Caneta Esc", 4, 10);
    await incluirItemApi(request, pedido.codPedido, produto.codProduto, 1);
    await page.goto(`/pedidos/${pedido.codPedido}/editar`);
    const botao = page.getByRole("button", { name: "Remover Caneta Esc" });
    await botao.focus();
    await page.keyboard.press("Enter");
    const dialogo = page.getByRole("dialog", { name: "Confirmar remoção" });
    await expect(dialogo).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialogo).toBeHidden();
    await expect(linhaDoItem(page, "Caneta Esc")).toBeVisible();
  });

  test("escolher cliente na busca só com Enter e digitação", async ({ page, request }) => {
    const cnpj = cnpjNovo();
    const cliente = await criarClienteApi(request, cnpj, `Cliente Teclado ${cnpj.slice(0, 8)}`);
    await abrirPedidos(page);
    await page.getByRole("button", { name: /^Cliente/ }).focus();
    await page.keyboard.press("Enter");
    const busca = page.getByRole("combobox", { name: "Buscar em Cliente" });
    await expect(busca).toBeFocused();
    await busca.pressSequentially(cliente.nome);
    // Enter só escolhe depois que a busca volta da API.
    await expect(page.getByRole("option", { name: cliente.nome })).toBeVisible();
    await expect(page.getByRole("option")).toHaveCount(1);
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: new RegExp(cliente.nome) })).toBeVisible();
    await expect(busca).toBeHidden();
  });
});
