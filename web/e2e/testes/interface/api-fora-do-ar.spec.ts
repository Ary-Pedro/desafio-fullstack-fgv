import { expect, test, type Page } from "@playwright/test";
import {
  API,
  abrirNovoPedido,
  cadastrarClienteUI,
  cadastrarProdutoUI,
  campoQuantidade,
  cnpjNovo,
  criarPedidoNovo,
  criarProdutoApi,
  estoqueApi,
  incluirItemApi,
  linhaDoItem,
  linhaDoProduto,
  procurarProduto,
  regiaoItens,
  marcaNova,
} from "../../support";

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

test.describe("API cai com a tela já aberta", () => {
  const avisos = (page: Page) => page.getByRole("region", { name: /Notifications/ });

  test("na edição, incluir, salvar e remover avisam e não mudam nada; quando a API volta, salvar funciona", async ({ page, request }) => {
    const { codPedido } = await criarPedidoNovo(request);
    const item = await criarProdutoApi(request, `Item Queda ${marcaNova()}`, 10, 5);
    const novo = await criarProdutoApi(request, `Novo Queda ${marcaNova()}`, 10, 5);
    await incluirItemApi(request, codPedido, item.codProduto, 1);
    await page.goto(`/pedidos/${codPedido}/editar`);
    await procurarProduto(page, novo.nome);
    const linha = linhaDoItem(page, item.nome);

    await page.route(`${API}/**`, (rota) => rota.abort());
    await linhaDoProduto(page, novo.nome).getByRole("button", { name: "Adicionar" }).click();
    await expect(avisos(page).getByText(AVISO)).toBeVisible();
    await campoQuantidade(linha, item.nome).fill("3");
    await linha.getByRole("button", { name: "Salvar" }).click();
    await expect(linha.getByText("Não foi salvo.")).toBeVisible();
    await expect(campoQuantidade(linha, item.nome)).toHaveValue("1");
    await linha.getByRole("button", { name: `Remover ${item.nome}` }).click();
    const janela = page.getByRole("dialog", { name: "Confirmar remoção" });
    await janela.getByRole("button", { name: "Remover item" }).click();
    await expect(janela).toBeHidden();
    await expect(regiaoItens(page).locator("li")).toHaveCount(1);
    expect([await estoqueApi(request, item), await estoqueApi(request, novo)]).toEqual([4, 5]);

    await page.unroute(`${API}/**`);
    await campoQuantidade(linha, item.nome).fill("3");
    await linha.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText(`${item.nome} atualizado.`)).toBeVisible();
    await expect(linha.getByText("Não foi salvo.")).toHaveCount(0);
    expect(await estoqueApi(request, item)).toBe(2);
  });

  test("a entrada de estoque avisa e mantém o que foi digitado, para tentar de novo", async ({ page, request }) => {
    const produto = await criarProdutoApi(request, `Entrada Queda ${marcaNova()}`, 10, 5);
    await page.goto(`/produtos/novo?busca=${encodeURIComponent(produto.nome)}`);
    const campo = page.getByLabel(`Unidades a dar entrada em ${produto.nome}`);
    await campo.fill("4");
    await page.route(`${API}/**`, (rota) => rota.abort());
    await page.getByRole("button", { name: "Dar entrada" }).click();
    await expect(avisos(page).getByText(AVISO)).toBeVisible();
    await expect(campo).toHaveValue("4");

    await page.unroute(`${API}/**`);
    await page.getByRole("button", { name: "Dar entrada" }).click();
    await expect(page.getByText("9 em estoque")).toBeVisible();
    expect(await estoqueApi(request, produto)).toBe(9);
  });
});
