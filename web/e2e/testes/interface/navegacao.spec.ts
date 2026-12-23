import { expect, test } from "@playwright/test";
import { API, abrirPedidos, cnpjNovo, criarClienteApi, criarPedidoApi, criarPedidoNovo } from "../../support";

// Caminhos fora do comum: endereço errado, página que acabou, lista vazia e erro inesperado. Todos têm saída com um clique.

for (const endereco of ["/nada", "/pedidos/0", "/pedidos/-1", "/pedidos/1.5", "/pedidos/99999999999", "/pedidos/abc/editar"]) {
  test(`${endereco} mostra a página não encontrada e volta para os pedidos`, async ({ page }) => {
    await page.goto(endereco);
    await expect(page.getByRole("heading", { name: "Página não encontrada" })).toBeVisible();
    await page.getByRole("link", { name: "Voltar para pedidos" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("heading", { name: "Pedidos", exact: true })).toBeVisible();
  });
}

test("cada tela mostra o próprio nome na aba do navegador", async ({ page, request }) => {
  const { codPedido } = await criarPedidoNovo(request);
  const nomes = {
    "/": "Pedidos",
    "/clientes/novo": "Clientes",
    "/produtos/novo": "Produtos",
    [`/pedidos/${codPedido}`]: "Pedido",
    [`/pedidos/${codPedido}/editar`]: "Editar pedido",
  };
  for (const [endereco, nome] of Object.entries(nomes)) {
    await page.goto(endereco);
    await expect(page).toHaveTitle(`${nome} · FGV Conhecimento`);
  }
});

test("página que não existe mais leva à primeira, com o mesmo filtro", async ({ page, request }) => {
  const cliente = await criarClienteApi(request);
  for (let i = 0; i < 5; i++) await criarPedidoApi(request, cliente.cnpj);
  await abrirPedidos(page, `?codCliente=${cliente.codCliente}&page=9`);
  await expect(page.getByText("Esta página não existe mais.")).toBeVisible();
  await page.getByRole("button", { name: "Ir para a primeira página" }).click();
  await expect(page.getByText("Página 1 de 1 · 5 pedidos")).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(5);
  await expect(page).toHaveURL(new RegExp(`\\?codCliente=${cliente.codCliente}$`));
});

test("cliente sem pedidos: abre o primeiro pelo botão da lista vazia, e fechar no X limpa o que foi digitado", async ({ page, request }) => {
  const cliente = await criarClienteApi(request, cnpjNovo());
  await abrirPedidos(page, `?codCliente=${cliente.codCliente}`);
  const novoPedido = page.getByRole("main").getByRole("button", { name: "Novo pedido" }).last();
  const janela = page.getByRole("dialog", { name: "Novo pedido" });
  const campo = janela.getByLabel("CNPJ do cliente");

  await novoPedido.click();
  await campo.fill("11222333000180");
  await janela.getByRole("button", { name: "Abrir pedido" }).click();
  await expect(janela.getByText("CNPJ inválido.")).toBeVisible();
  await janela.getByRole("button", { name: "Fechar" }).click();
  await expect(janela).toBeHidden();

  await novoPedido.click();
  await expect(campo).toHaveValue("");
  await expect(janela.getByText("CNPJ inválido.")).toHaveCount(0);
  await campo.fill(cliente.cnpj);
  await janela.getByRole("button", { name: "Abrir pedido" }).click();
  await expect(page.getByRole("heading", { name: /^Editar pedido \d+$/ })).toBeVisible();
});

test("erro inesperado mostra a tela de erro, e Tentar novamente recupera o pedido", async ({ page, request }) => {
  const { codPedido } = await criarPedidoNovo(request);
  // A resposta vem sem os dados do pedido, e a tela não consegue ser montada.
  const semDados = `${API}/api/pedidos/${codPedido}`;
  await page.route(semDados, (rota) => rota.fulfill({ json: {} }));
  await page.goto(`/pedidos/${codPedido}`);
  await expect(page.getByRole("heading", { name: "Algo deu errado" })).toBeVisible();
  await page.unroute(semDados);
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(page.getByRole("heading", { name: `Pedido ${codPedido}` })).toBeVisible();
  await expect(page.getByText("Nenhum item neste pedido.")).toBeVisible();
});
