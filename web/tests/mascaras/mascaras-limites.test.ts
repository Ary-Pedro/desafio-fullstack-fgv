import { describe, expect, it } from "vitest";
import { cnpjValido, dicaQuantidade, formatarData, mascaraMoeda, mascaraQuantidade } from "@/lib/mascaras";

describe("limites das máscaras", () => {
  // Cobre os restos 0, 1 e 2 da conta: com 0 ou 1, o dígito é 0; com 2, o dígito é 9.
  it.each(["11222017000100", "11222001000105", "11222003000196", "11222008000119"])("aceita o CNPJ %s", (cnpj) => {
    expect(cnpjValido(cnpj)).toBe(true);
  });

  it("confere os dois dígitos, e não só um deles", () => {
    expect(cnpjValido("11222333000180")).toBe(false);
    expect(cnpjValido("11222333000191")).toBe(false);
  });

  it("zeros à esquerda não contam no teto do preço", () => {
    expect(mascaraMoeda("000000000123")).toBe("1,23");
  });

  it("com uma única unidade disponível ainda mostra a dica", () => {
    expect(dicaQuantidade("", 1)).toBe("1 a 1");
  });

  it("quantidade só com zeros fica vazia", () => {
    expect(mascaraQuantidade("000")).toBe("");
  });

  it("data com hora é convertida para o dia de Brasília", () => {
    expect(formatarData("2030-06-02T01:00:00Z")).toBe("01/06/2030");
  });
});
