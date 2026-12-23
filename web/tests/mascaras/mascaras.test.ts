import { describe, expect, it } from "vitest";
import {
  dicaQuantidade,
  formatarData,
  formatarMoeda,
  formatarQuantidade,
  mascaraMoeda,
  mascaraQuantidade,
  paraNumero,
  paraQuantidade,
} from "@/lib/mascaras";

describe("Cadastrar produto: máscara do preço", () => {
  it("os dígitos viram centavos, sem vírgula digitada", () => {
    expect(mascaraMoeda("1")).toBe("0,01");
    expect(mascaraMoeda("1234")).toBe("12,34");
    expect(mascaraMoeda("123456")).toBe("1.234,56");
  });

  it("zeros à esquerda não aparecem", () => {
    expect(mascaraMoeda("00012")).toBe("0,12");
    expect(mascaraMoeda("0")).toBe("0,00");
  });

  it("campo vazio continua vazio e letras são ignoradas", () => {
    expect(mascaraMoeda("")).toBe("");
    expect(mascaraMoeda("R$ 12a")).toBe("0,12");
  });

  it("o teto é 9.999.999,99 e dígitos além do nono são ignorados", () => {
    expect(mascaraMoeda("999999999")).toBe("9.999.999,99");
    expect(mascaraMoeda("1234567890")).toBe("1.234.567,89");
  });

  it("paraNumero lê o texto pt-BR como número", () => {
    expect(paraNumero("1.234,56")).toBe(1234.56);
    expect(paraNumero("12,5")).toBe(12.5);
    expect(paraNumero("")).toBe(0);
  });
});

describe("máscara da quantidade", () => {
  it("exibe com separador de milhar", () => {
    expect(mascaraQuantidade("1000")).toBe("1.000");
    expect(mascaraQuantidade("100000")).toBe("100.000");
  });

  it("trava em 100.000 mesmo digitando mais", () => {
    expect(mascaraQuantidade("100001")).toBe("100.000");
    expect(mascaraQuantidade("123456789")).toBe("100.000");
  });

  it("trava no estoque disponível quando ele é menor que o teto", () => {
    expect(mascaraQuantidade("9", 3)).toBe("3");
    expect(mascaraQuantidade("50", 30)).toBe("30");
  });

  it("zero, vazio e zeros à esquerda somem ou se reduzem", () => {
    expect(mascaraQuantidade("0")).toBe("");
    expect(mascaraQuantidade("000")).toBe("");
    expect(mascaraQuantidade("")).toBe("");
    expect(mascaraQuantidade("007")).toBe("7");
  });

  it("dica mostra o intervalo, ou o máximo quando o campo chega nele", () => {
    expect(dicaQuantidade("2", 5)).toBe("1 a 5");
    expect(dicaQuantidade("5", 5)).toBe("Máx. 5");
    expect(dicaQuantidade("100.000", 250000)).toBe("Máx. 100.000");
    expect(dicaQuantidade("50", 100000)).toBe("1 a 100.000");
  });

  it("sem estoque a dica fica vazia", () => {
    expect(dicaQuantidade("", 0)).toBe("");
  });

  it("paraQuantidade lê o texto com pontos como inteiro", () => {
    expect(paraQuantidade("1.000")).toBe(1000);
    expect(paraQuantidade("")).toBe(0);
    expect(formatarQuantidade(100000)).toBe("100.000");
  });
});

describe("exibição de valores e datas", () => {
  it("formata moeda BRL", () => {
    expect(formatarMoeda(1250)).toMatch(/R\$\s1\.250,00/);
    expect(formatarMoeda(0)).toMatch(/R\$\s0,00/);
  });

  it("data pura AAAA-MM-DD vira DD/MM/AAAA", () => {
    expect(formatarData("2026-05-05")).toBe("05/05/2026");
  });

  it("data com hora usa o dia de Brasília (23:30 de Brasília ainda é o mesmo dia)", () => {
    expect(formatarData("2026-05-06T02:30:00Z")).toBe("05/05/2026");
  });
});
