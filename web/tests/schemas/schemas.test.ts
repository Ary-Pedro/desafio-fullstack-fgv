import { describe, expect, it } from "vitest";
import { clienteSchema, itemSchema, produtoSchema } from "@/lib/schemas";

// Lista as mensagens de erro da validação. Fica vazia quando os dados são aceitos.
function mensagens(resultado: { success: boolean; error?: { issues: { message: string }[] } }): string[] {
  return resultado.success ? [] : (resultado.error?.issues.map((i) => i.message) ?? []);
}

const clienteBase = { cnpj: "11222333000181", nome: "Ana Ltda", email: "compras@ana.com.br" };
const produtoBase = { nome: "Monitor", preco: "1.250,00", estoque: "5" };

describe("Cadastrar cliente: schema", () => {
  it("aceita dados válidos e apara nome e e-mail", () => {
    const r = clienteSchema.safeParse({ ...clienteBase, nome: "  Ana Ltda  ", email: " compras@ana.com.br " });
    expect(r.success).toBe(true);
    expect(r.data).toMatchObject({ nome: "Ana Ltda", email: "compras@ana.com.br" });
  });

  it("recusa nome vazio ou só com espaços", () => {
    expect(mensagens(clienteSchema.safeParse({ ...clienteBase, nome: "   " }))).toContain("Informe o nome.");
  });

  it("recusa nome com mais de 150 caracteres", () => {
    expect(mensagens(clienteSchema.safeParse({ ...clienteBase, nome: "a".repeat(151) }))).toContain(
      "Nome deve ter até 150 caracteres.",
    );
  });

  it("recusa e-mail malformado", () => {
    expect(mensagens(clienteSchema.safeParse({ ...clienteBase, email: "ana@" }))).toContain("E-mail inválido.");
  });

  it("recusa e-mail com mais de 254 caracteres", () => {
    const longo = `${"a".repeat(250)}@x.com`;
    expect(mensagens(clienteSchema.safeParse({ ...clienteBase, email: longo }))).toContain(
      "E-mail deve ter até 254 caracteres.",
    );
  });

  it("recusa CNPJ inválido", () => {
    expect(mensagens(clienteSchema.safeParse({ ...clienteBase, cnpj: "11222333000180" }))).toEqual(["CNPJ inválido."]);
  });
});

describe("Cadastrar produto: schema", () => {
  it("converte preço pt-BR em número e estoque em inteiro", () => {
    const r = produtoSchema.safeParse(produtoBase);
    expect(r.success).toBe(true);
    expect(r.data).toEqual({ nome: "Monitor", preco: 1250, estoque: 5 });
  });

  it("aceita o menor preço, 0,01", () => {
    expect(produtoSchema.safeParse({ ...produtoBase, preco: "0,01" }).data?.preco).toBe(0.01);
  });

  it("recusa preço zero ou vazio", () => {
    expect(mensagens(produtoSchema.safeParse({ ...produtoBase, preco: "0,00" }))).toContain(
      "Preço deve estar entre 0,01 e 9.999.999,99.",
    );
    expect(mensagens(produtoSchema.safeParse({ ...produtoBase, preco: "" }))).toContain(
      "Preço deve estar entre 0,01 e 9.999.999,99.",
    );
  });

  it("aceita o teto 9.999.999,99 e recusa acima dele", () => {
    expect(produtoSchema.safeParse({ ...produtoBase, preco: "9.999.999,99" }).success).toBe(true);
    expect(mensagens(produtoSchema.safeParse({ ...produtoBase, preco: "10.000.000,00" }))).toContain(
      "Preço deve estar entre 0,01 e 9.999.999,99.",
    );
  });

  it("aceita estoque inicial zero e o teto de 1.000.000", () => {
    expect(produtoSchema.safeParse({ ...produtoBase, estoque: "0" }).data?.estoque).toBe(0);
    expect(produtoSchema.safeParse({ ...produtoBase, estoque: "1000000" }).success).toBe(true);
  });

  it("aceita estoque com ponto de milhar", () => {
    expect(produtoSchema.safeParse({ ...produtoBase, estoque: "1.000" }).data?.estoque).toBe(1000);
    expect(produtoSchema.safeParse({ ...produtoBase, estoque: "1.000.000" }).data?.estoque).toBe(1000000);
  });

  it("recusa estoque acima de 1.000.000", () => {
    expect(mensagens(produtoSchema.safeParse({ ...produtoBase, estoque: "1000001" }))).toContain(
      "Estoque deve estar entre 0 e 1.000.000.",
    );
  });

  it("recusa estoque que não é inteiro não negativo", () => {
    for (const estoque of ["1,5", "1.5", "1.00", "-1", "", "2a"]) {
      expect(mensagens(produtoSchema.safeParse({ ...produtoBase, estoque }))).toContain(
        "Estoque deve ser um número inteiro.",
      );
    }
  });

  it("recusa nome vazio", () => {
    expect(mensagens(produtoSchema.safeParse({ ...produtoBase, nome: " " }))).toContain("Informe o nome.");
  });
});

describe("Incluir item: schema da quantidade", () => {
  const itemBase = { codProduto: 10, quantidade: "1000", precoUnitario: "1.250,00" };

  it("converte quantidade e preço do item", () => {
    const r = itemSchema.safeParse(itemBase);
    expect(r.data).toEqual({ codProduto: 10, quantidade: 1000, precoUnitario: 1250 });
  });

  it("aceita quantidade 1 e o teto de 100.000", () => {
    expect(itemSchema.safeParse({ ...itemBase, quantidade: "1" }).success).toBe(true);
    expect(itemSchema.safeParse({ ...itemBase, quantidade: "100000" }).success).toBe(true);
  });

  it("recusa quantidade zero ou acima de 100.000", () => {
    const msg = "Quantidade deve estar entre 1 e 100.000.";
    expect(mensagens(itemSchema.safeParse({ ...itemBase, quantidade: "0" }))).toContain(msg);
    expect(mensagens(itemSchema.safeParse({ ...itemBase, quantidade: "100001" }))).toContain(msg);
  });

  it("recusa quantidade não inteira", () => {
    expect(mensagens(itemSchema.safeParse({ ...itemBase, quantidade: "1,5" }))).toContain(
      "Quantidade deve ser um número inteiro.",
    );
  });

  it("recusa código de produto que não é positivo", () => {
    expect(itemSchema.safeParse({ ...itemBase, codProduto: 0 }).success).toBe(false);
  });
});
