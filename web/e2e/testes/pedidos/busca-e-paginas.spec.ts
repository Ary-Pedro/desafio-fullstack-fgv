import { expect, test } from "@playwright/test";
import {
  abrirPedidos,
  campoQuantidade,
  cnpjNovo,
  criarClienteApi,
  criarPedidoApi,
  criarPedidoNovo,
  criarProdutoApi,
  incluirItemApi,
  linhaDoProduto,
  regiaoProdutos,
  marcaNova,
} from "../../support";

// Listas que vêm em páginas da API: produtos na edição, clientes no filtro e o filtro no endereço.

test.describe("Busca e páginas", () => {
  test("produtos: busca sem acento, duas páginas e incluir a partir da segunda", async ({ page, request }) => {
    const grupo = `Ímã ${marcaNova()}`;
    for (let i = 1; i <= 12; i++) await criarProdutoApi(request, `${grupo} ${String(i).padStart(2, "0")}`, 3, 5);
    const pedido = await criarPedidoNovo(request);
    await page.goto(`/pedidos/${pedido.codPedido}/editar`);
    const produtos = regiaoProdutos(page);

    await produtos.getByRole("searchbox", { name: "Buscar produto" }).fill(grupo.replace("Ímã", "ima"));
    await expect(produtos.getByText("Página 1 de 2 · 12 produtos")).toBeVisible();
    await produtos.getByRole("button", { name: "Próxima" }).click();
    await expect(produtos.getByText("Página 2 de 2 · 12 produtos")).toBeVisible();

    const ultimo = `${grupo} 12`;
    const linha = linhaDoProduto(page, ultimo);
    await campoQuantidade(linha, ultimo).fill("2");
    await linha.getByRole("button", { name: "Adicionar" }).click();
    await expect(page.getByText(`${ultimo} incluído no pedido.`)).toBeVisible();
    // Depois de incluir o produto, a lista continua na mesma página.
    await expect(linha.getByText("3 em estoque")).toBeVisible();
    await expect(produtos.getByText("Página 2 de 2 · 12 produtos")).toBeVisible();

    await produtos.getByRole("button", { name: "Anterior" }).click();
    await expect(produtos.getByText("Página 1 de 2 · 12 produtos")).toBeVisible();
    await expect(produtos.locator("li")).toHaveCount(10);
  });

  test("clientes: a lista suspensa pagina, busca e filtra os pedidos", async ({ page, request }) => {
    const grupo = `Açaí ${marcaNova()}`;
    const clientes = [];
    for (let i = 1; i <= 10; i++) clientes.push(await criarClienteApi(request, cnpjNovo(), `${grupo} ${String(i).padStart(2, "0")}`));
    const pedido = await criarPedidoApi(request, clientes[9].cnpj);

    await abrirPedidos(page);
    await page.getByRole("button", { name: /^Cliente/ }).click();
    const busca = page.getByRole("combobox", { name: "Buscar em Cliente" });
    await busca.fill(grupo.replace("Açaí", "acai"));
    const paginas = page.getByRole("navigation", { name: "Páginas de Cliente" });
    await expect(paginas.getByText("Página 1 de 2 · 10 registros")).toBeVisible();
    await paginas.getByRole("button", { name: "Próxima" }).click();
    await expect(page.getByRole("option")).toHaveCount(2);
    await paginas.getByRole("button", { name: "Anterior" }).click();
    await expect(page.getByRole("option")).toHaveCount(8);
    await paginas.getByRole("button", { name: "Próxima" }).click();
    await page.getByRole("option", { name: clientes[9].nome }).click();

    await expect(page.getByRole("link", { name: `Pedido ${pedido.codPedido}` })).toBeVisible();
    await expect(page.getByText("Página 1 de 1 · 1 pedido", { exact: true })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`codCliente=${clientes[9].codCliente}`));
  });

  test("o filtro continua depois de abrir um pedido, voltar e recarregar", async ({ page, request }) => {
    const cliente = await criarClienteApi(request, cnpjNovo(), `Cliente Voltar ${marcaNova()}`);
    const pedido = await criarPedidoApi(request, cliente.cnpj);
    const produto = await criarProdutoApi(request, `Item Voltar ${marcaNova()}`, 2, 3);
    await incluirItemApi(request, pedido.codPedido, produto.codProduto, 1);

    await abrirPedidos(page, `?codCliente=${cliente.codCliente}`);
    const nomeNoFiltro = page.getByRole("button", { name: new RegExp(cliente.nome) });
    await expect(nomeNoFiltro).toBeVisible();
    await page.getByRole("link", { name: `Pedido ${pedido.codPedido}` }).click();
    await expect(page.getByRole("heading", { name: `Pedido ${pedido.codPedido}` })).toBeVisible();
    await page.goBack();
    await expect(nomeNoFiltro).toBeVisible();
    await page.reload();
    await expect(nomeNoFiltro).toBeVisible();
    await expect(page.getByText("Página 1 de 1 · 1 pedido", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Limpar filtros" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("endereço alterado à mão com valores inválidos abre a lista sem filtro", async ({ page }) => {
    await page.goto("/?dataInicio=ontem&codCliente=abc&page=-3");
    await expect(page.getByRole("heading", { name: "Pedidos" })).toBeVisible();
    await expect(page.getByLabel("Data inicial")).toHaveValue("");
    await expect(page.getByRole("button", { name: /Todos os clientes/ })).toBeVisible();
  });
});
