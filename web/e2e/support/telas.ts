import { expect, type APIRequestContext, type Locator, type Page } from "@playwright/test";
import { pedidoDoClienteApi } from "./api";

// Passos repetidos nas telas. As verificações principais ficam nos testes.

/** Abre a lista e espera os pedidos. Antes disso, a página pode ainda não responder a cliques. */
export async function abrirPedidos(page: Page, parametros = "") {
  await page.goto(`/${parametros}`);
  await expect(page.getByRole("main").getByText("Carregando…")).toHaveCount(0);
}

export async function cadastrarClienteUI(page: Page, cnpj: string, nome: string, email: string) {
  await page.goto("/clientes/novo");
  await enviarCliente(page, cnpj, nome, email);
}

export async function enviarCliente(page: Page, cnpj: string, nome: string, email: string) {
  await page.getByLabel("CNPJ", { exact: true }).fill(cnpj);
  await page.getByLabel("Nome", { exact: true }).fill(nome);
  await page.getByLabel("E-mail", { exact: true }).fill(email);
  await page.getByRole("button", { name: "Cadastrar cliente" }).click();
}

/** Preço em centavos digitados (ex.: "89990" vira 899,90). */
export async function cadastrarProdutoUI(page: Page, nome: string, precoDigitos: string, estoque: string) {
  await page.goto("/produtos/novo");
  await enviarProduto(page, nome, precoDigitos, estoque);
}

export async function enviarProduto(page: Page, nome: string, precoDigitos: string, estoque: string) {
  await page.getByLabel("Nome", { exact: true }).fill(nome);
  await page.getByLabel("Preço (R$)", { exact: true }).fill(precoDigitos);
  await page.getByLabel("Estoque inicial", { exact: true }).fill(estoque);
  await page.getByRole("button", { name: "Cadastrar produto" }).click();
}

export async function abrirNovoPedido(page: Page, cnpj: string) {
  await abrirPedidos(page);
  await enviarNovoPedido(page, cnpj);
}

export async function enviarNovoPedido(page: Page, cnpj: string) {
  await page.getByRole("main").getByRole("button", { name: "Novo pedido" }).first().click();
  const dialogo = page.getByRole("dialog", { name: "Novo pedido" });
  await dialogo.getByLabel("CNPJ do cliente").fill(cnpj);
  await dialogo.getByRole("button", { name: "Abrir pedido" }).click();
}

/** Filtro de cliente na lista: digita o texto de busca e escolhe a opção com o nome. */
export async function filtrarPorCliente(page: Page, nome: string, busca: string = nome) {
  await page.getByRole("button", { name: /^Cliente/ }).click();
  await page.getByRole("combobox", { name: "Buscar em Cliente" }).fill(busca);
  await page.getByRole("option", { name: nome }).click();
}

export const regiaoItens = (page: Page) => page.getByRole("region", { name: "Itens" });
export const regiaoProdutos = (page: Page) => page.getByRole("region", { name: "Produtos" });

export function linhaDoProduto(page: Page, nome: string): Locator {
  return regiaoProdutos(page)
    .locator("form")
    .filter({ has: page.getByLabel(`Quantidade de ${nome}`, { exact: true }) });
}

export function linhaDoItem(page: Page, nome: string): Locator {
  return regiaoItens(page)
    .locator("form")
    .filter({ has: page.getByLabel(`Quantidade de ${nome}`, { exact: true }) });
}

/** Procura o produto na tela de edição: a lista vem em páginas. */
export async function procurarProduto(page: Page, nome: string) {
  await regiaoProdutos(page).getByRole("searchbox", { name: "Buscar produto" }).fill(nome);
  await expect(linhaDoProduto(page, nome)).toBeVisible();
}

/** Inclui pela linha do produto na lista de produtos da tela de edição. */
export async function incluirProduto(page: Page, nome: string, quantidade: string) {
  await procurarProduto(page, nome);
  const linha = linhaDoProduto(page, nome);
  await linha.getByLabel(`Quantidade de ${nome}`, { exact: true }).fill(quantidade);
  await linha.getByRole("button", { name: "Adicionar" }).click();
}

export async function urlEditarApi(request: APIRequestContext, cnpj: string): Promise<string> {
  return `/pedidos/${await pedidoDoClienteApi(request, cnpj)}/editar`;
}

// O valor ao lado de "Total do pedido": o mesmo número pode aparecer também em linhas e subtotais.
export const totalDoPedido = (page: Page) => page.getByText("Total do pedido", { exact: true }).locator("..").locator("span").last();

export const campoQuantidade = (linha: Locator, produto: string) =>
  linha.getByLabel(`Quantidade de ${produto}`, { exact: true });
