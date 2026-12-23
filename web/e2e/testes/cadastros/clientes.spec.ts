import { expect, test } from "@playwright/test";
import { CNPJ_NAO_CADASTRADO, cadastrarClienteUI, cnpjNovo, criarClienteApi } from "../../support";

// Cadastrar cliente (Vendedor, /clientes/novo): sucesso, erros de campo e CNPJ repetido.

test.describe("Cadastro de cliente", () => {
  test("cadastra o cliente com dados válidos e limpa o formulário", async ({ page }) => {
    const cnpj = cnpjNovo();
    await cadastrarClienteUI(page, cnpj, "Empresa Sucesso", "sucesso@exemplo.com.br");
    await expect(page.getByText("Cliente cadastrado.")).toBeVisible();
    await expect(page.getByLabel("CNPJ", { exact: true })).toHaveValue("");
    await expect(page.getByLabel("Nome", { exact: true })).toHaveValue("");
  });

  test("CNPJ com dígito verificador errado mostra CNPJ inválido e não envia", async ({ page }) => {
    const requisicoes: string[] = [];
    page.on("request", (r) => {
      if (r.method() === "POST" && r.url().includes("/api/clientes")) requisicoes.push(r.url());
    });
    await cadastrarClienteUI(page, "11222333000180", "Empresa Inválida", "invalida@exemplo.com.br");
    await expect(page.getByText("CNPJ inválido.")).toBeVisible();
    expect(requisicoes).toHaveLength(0);
  });

  test("CNPJ vazio mostra CNPJ inválido", async ({ page }) => {
    await cadastrarClienteUI(page, "", "Empresa Sem CNPJ", "semcnpj@exemplo.com.br");
    await expect(page.getByText("CNPJ inválido.")).toBeVisible();
  });

  test("CNPJ com letras é convertido para maiúsculas e aceito pela máscara", async ({ page }) => {
    await page.goto("/clientes/novo");
    await page.getByLabel("CNPJ", { exact: true }).fill("12abc34501de35");
    await expect(page.getByLabel("CNPJ", { exact: true })).toHaveValue(/^12\.ABC\.345\/01DE-35$/);
  });

  test("nome vazio mostra o aviso de campo", async ({ page }) => {
    await cadastrarClienteUI(page, cnpjNovo(), "", "semnome@exemplo.com.br");
    await expect(page.getByText("Informe o nome.")).toBeVisible();
  });

  test("nome com 151 caracteres mostra o limite", async ({ page }) => {
    await cadastrarClienteUI(page, cnpjNovo(), "A".repeat(151), "longo@exemplo.com.br");
    await expect(page.getByText("Nome deve ter até 150 caracteres.")).toBeVisible();
  });

  test("e-mail sem @ mostra E-mail inválido", async ({ page }) => {
    await cadastrarClienteUI(page, cnpjNovo(), "Empresa Email", "emailsemarroba");
    await expect(page.getByText("E-mail inválido.")).toBeVisible();
  });

  test("e-mail com 255 caracteres mostra o limite de 254", async ({ page }) => {
    await cadastrarClienteUI(page, cnpjNovo(), "Empresa Email Longo", `${"a".repeat(249)}@b.com`);
    await expect(page.getByText("E-mail deve ter até 254 caracteres.")).toBeVisible();
  });

  test("CNPJ já cadastrado mostra CNPJ já cadastrado e mantém os outros campos", async ({ page, request }) => {
    const existente = await criarClienteApi(request);
    await cadastrarClienteUI(page, existente.cnpj, "Empresa Repetida", "repetida@exemplo.com.br");
    await expect(page.getByText("CNPJ já cadastrado.")).toBeVisible();
    await expect(page.getByLabel("Nome", { exact: true })).toHaveValue("Empresa Repetida");
    await expect(page.getByLabel("E-mail", { exact: true })).toHaveValue("repetida@exemplo.com.br");
  });

  test("CNPJ sem máscara repete um cadastro feito com máscara", async ({ page, request }) => {
    const existente = await criarClienteApi(request);
    const semMascara = existente.cnpj;
    await cadastrarClienteUI(page, semMascara, "Outra Empresa", "outra@exemplo.com.br");
    await expect(page.getByText("CNPJ já cadastrado.")).toBeVisible();
  });

  test("CNPJ alfanumérico válido é mascarado e não mostra erro", async ({ page }) => {
    await page.goto("/clientes/novo");
    await page.getByLabel("CNPJ", { exact: true }).fill(CNPJ_NAO_CADASTRADO);
    await expect(page.getByLabel("CNPJ", { exact: true })).toHaveValue("12.ABC.345/01DE-35");
    await expect(page.getByText("CNPJ inválido.")).toBeHidden();
  });
});
