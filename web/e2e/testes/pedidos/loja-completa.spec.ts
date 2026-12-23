import { expect, test, type Page } from "@playwright/test";
import {
  abrirPedidos,
  campoQuantidade,
  cnpjNovo,
  enviarCliente,
  enviarNovoPedido,
  enviarProduto,
  linhaDoItem,
  linhaDoProduto,
  reais,
  regiaoItens,
  regiaoProdutos,
  totalDoPedido,
  marcaNova,
} from "../../support";

// A loja do começo ao fim, com cinco clientes, cinco produtos, cinco pedidos e cinco itens.
// Só a primeira tela é aberta pelo endereço. Daí em diante, tudo é alcançado com cliques.

const marca = marcaNova();
const cinco = [1, 2, 3, 4, 5];
const clientes = cinco.map((i) => ({ cnpj: cnpjNovo(), nome: `Loja ${marca} ${i}`, email: `loja${i}@exemplo.com.br` }));
const produtos = cinco.map((i) => ({ nome: `Peça ${marca} ${i}`, preco: i * 10, estoque: i }));
const ENTRADA = 5;

/** Confere o aviso e fecha no X, para o próximo aviso igual não ser confundido com este. */
async function fecharAviso(page: Page, texto: string) {
  const aviso = page.locator("[data-sonner-toast]").filter({ hasText: texto });
  await expect(aviso).toBeVisible();
  await aviso.locator("[data-close-button]").click();
  await expect(aviso).toHaveCount(0);
}

test("a loja do começo ao fim, só com cliques", async ({ page }) => {
  test.slow();
  const codigos: number[] = [];
  let total = 0;

  const irPara = async (item: string, titulo: string) => {
    const link = page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: item });
    await link.click();
    await expect(page.getByRole("heading", { name: titulo, exact: true })).toBeVisible();
    await expect(link).toHaveAttribute("aria-current", "page");
  };

  await test.step("cadastra cinco clientes", async () => {
    await abrirPedidos(page);
    await irPara("Clientes", "Novo cliente");
    for (const { cnpj, nome, email } of clientes) {
      await enviarCliente(page, cnpj, nome, email);
      await fecharAviso(page, "Cliente cadastrado.");
      for (const campo of ["CNPJ", "Nome", "E-mail"]) await expect(page.getByLabel(campo, { exact: true })).toHaveValue("");
    }
  });

  await test.step("cadastra cinco produtos e dá entrada no estoque de cada um", async () => {
    await irPara("Produtos", "Novo produto");
    for (const { nome, preco, estoque } of produtos) {
      await enviarProduto(page, nome, String(preco * 100), String(estoque));
      await fecharAviso(page, "Produto cadastrado.");
    }
    const painel = page.getByRole("region", { name: "Entrada de estoque" });
    await painel.getByRole("searchbox", { name: "Buscar produto" }).fill(marca);
    await expect(painel.locator("li")).toHaveCount(5);
    for (const { nome, estoque } of produtos) {
      const linha = painel.locator("li").filter({ hasText: nome });
      await expect(linha.getByText(`${estoque} em estoque`)).toBeVisible();
      await linha.getByLabel(`Unidades a dar entrada em ${nome}`).fill(String(ENTRADA));
      await linha.getByRole("button", { name: "Dar entrada" }).click();
      await fecharAviso(page, `Entrada registrada em ${nome}.`);
      await expect(linha.getByText(`${estoque + ENTRADA} em estoque`)).toBeVisible();
    }
  });

  await test.step("abre um pedido para cada cliente", async () => {
    for (const { cnpj } of clientes) {
      await irPara("Pedidos", "Pedidos");
      await enviarNovoPedido(page, cnpj);
      await page.waitForURL(/\/pedidos\/\d+\/editar$/);
      await fecharAviso(page, "Pedido aberto.");
      codigos.push(Number(page.url().split("/").at(-2)));
      await expect(page.getByRole("heading", { name: `Editar pedido ${codigos.at(-1)}` })).toBeVisible();
      await expect(totalDoPedido(page)).toHaveText(reais(0));
    }
    expect(new Set(codigos).size).toBe(5);
  });

  await test.step("inclui os cinco produtos no último pedido", async () => {
    await regiaoProdutos(page).getByRole("searchbox", { name: "Buscar produto" }).fill(marca);
    await expect(regiaoProdutos(page).locator("li")).toHaveCount(5);
    for (const { nome, preco, estoque } of produtos) {
      const linha = linhaDoProduto(page, nome);
      await campoQuantidade(linha, nome).fill("2");
      await linha.getByRole("button", { name: "Adicionar" }).click();
      await fecharAviso(page, `${nome} incluído no pedido.`);
      total += preco * 2;
      await expect(totalDoPedido(page)).toHaveText(reais(total));
      await expect(linha.getByText(`${estoque + ENTRADA - 2} em estoque`)).toBeVisible();
    }
    await expect(regiaoItens(page).locator("li")).toHaveCount(5);
  });

  await test.step("altera os cinco itens: a quantidade nos ímpares e o preço nos pares", async () => {
    for (const [i, { nome, preco }] of produtos.entries()) {
      const linha = linhaDoItem(page, nome);
      if (i % 2 === 0) await campoQuantidade(linha, nome).fill("3");
      else await linha.getByLabel(`Preço unitário de ${nome}`).fill(String((preco + 1) * 100));
      await linha.getByRole("button", { name: "Salvar" }).click();
      await fecharAviso(page, `${nome} atualizado.`);
      total += i % 2 === 0 ? preco : 2;
      await expect(totalDoPedido(page)).toHaveText(reais(total));
      await expect(linha.getByText(`Subtotal ${reais(i % 2 === 0 ? preco * 3 : (preco + 1) * 2)}`)).toBeVisible();
    }
  });

  await test.step("confere os cinco itens no detalhe e manda imprimir", async () => {
    await page.getByRole("link", { name: "Ver pedido" }).click();
    await expect(page.getByRole("heading", { name: `Pedido ${codigos[4]}`, exact: true })).toBeVisible();
    for (const [i, { nome, preco }] of produtos.entries()) {
      const [quantidade, unitario] = i % 2 === 0 ? [3, preco] : [2, preco + 1];
      await expect(regiaoItens(page).getByRole("row", { name: new RegExp(nome) }).getByRole("cell")).toHaveText([
        nome,
        String(quantidade),
        reais(unitario),
        reais(unitario * quantidade),
      ]);
    }
    await expect(totalDoPedido(page)).toHaveText(reais(total));
    // A janela de impressão é do navegador e o teste não a enxerga. Aqui ela é trocada por uma marca na página.
    await page.evaluate(() => {
      window.print = () => document.body.setAttribute("data-impresso", "");
    });
    await page.getByRole("button", { name: "Imprimir" }).click();
    await expect(page.locator("body[data-impresso]")).toBeVisible();
  });

  await test.step("remove os cinco itens; desistir no X ou em Cancelar mantém o item", async () => {
    await page.getByRole("link", { name: "Editar pedido" }).click();
    await regiaoProdutos(page).getByRole("searchbox", { name: "Buscar produto" }).fill(marca);
    const janela = page.getByRole("dialog", { name: "Confirmar remoção" });
    for (const desistir of ["Fechar", "Cancelar"]) {
      await page.getByRole("button", { name: `Remover ${produtos[0].nome}` }).click();
      await janela.getByRole("button", { name: desistir }).click();
      await expect(janela).toBeHidden();
      await expect(regiaoItens(page).locator("li")).toHaveCount(5);
    }
    for (const [i, { nome, estoque }] of produtos.entries()) {
      await page.getByRole("button", { name: `Remover ${nome}` }).click();
      await expect(janela.getByText(`Remover ${nome} do pedido?`)).toBeVisible();
      await janela.getByRole("button", { name: "Remover item" }).click();
      await fecharAviso(page, "Item removido.");
      await expect(regiaoItens(page).locator("li")).toHaveCount(4 - i);
      await expect(linhaDoProduto(page, nome).getByText(`${estoque + ENTRADA} em estoque`)).toBeVisible();
    }
    await expect(regiaoItens(page).getByText("Nenhum item. Escolha um produto abaixo para incluir.")).toBeVisible();
    await expect(totalDoPedido(page)).toHaveText(reais(0));
  });

  await test.step("acha os cinco pedidos pelo cliente e abre cada um clicando na linha", async () => {
    await page.getByRole("link", { name: "FGV Conhecimento: ir para os pedidos" }).click();
    const filtro = page.getByRole("button", { name: /^Cliente/ });
    for (const [i, { nome }] of clientes.entries()) {
      await filtro.click();
      await page.getByRole("combobox", { name: "Buscar em Cliente" }).fill(marca);
      await expect(page.getByRole("option")).toHaveCount(5);
      await page.getByRole("option", { name: nome }).click();
      await expect(page.getByText("Página 1 de 1 · 1 pedido", { exact: true })).toBeVisible();
      await page.getByRole("cell", { name: nome }).click();
      await expect(page.getByRole("heading", { name: `Pedido ${codigos[i]}`, exact: true })).toBeVisible();
      await expect(page.getByText(nome, { exact: true })).toBeVisible();
      await page.goBack();
      await expect(filtro).toContainText(nome);
    }
    await filtro.click();
    await page.getByRole("option", { name: "Todos os clientes" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(filtro).toContainText("Todos os clientes");
    await expect(page.getByRole("button", { name: "Limpar filtros" })).toBeDisabled();
  });
});
