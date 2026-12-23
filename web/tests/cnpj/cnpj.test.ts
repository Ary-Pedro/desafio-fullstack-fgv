import { describe, expect, it } from "vitest";
import { cnpjValido, mascaraCnpj } from "@/lib/mascaras";

describe("Cadastrar cliente: validação do CNPJ", () => {
  it("aceita CNPJ numérico válido com e sem máscara", () => {
    expect(cnpjValido("11222333000181")).toBe(true);
    expect(cnpjValido("11.222.333/0001-81")).toBe(true);
  });

  it("aceita CNPJ alfanumérico válido com e sem máscara, em maiúsculas ou minúsculas", () => {
    expect(cnpjValido("12ABC34501DE35")).toBe(true);
    expect(cnpjValido("12.ABC.345/01DE-35")).toBe(true);
    expect(cnpjValido("12abc34501de35")).toBe(true);
  });

  it("recusa CNPJ com dígito verificador errado", () => {
    expect(cnpjValido("11222333000180")).toBe(false);
    expect(cnpjValido("12ABC34501DE34")).toBe(false);
  });

  it("recusa sequência de um único caractere repetido", () => {
    expect(cnpjValido("00000000000000")).toBe(false);
    expect(cnpjValido("AAAAAAAAAAAAAA")).toBe(false);
  });

  it("recusa tamanho diferente de 14 caracteres e texto vazio", () => {
    expect(cnpjValido("1122233300018")).toBe(false);
    expect(cnpjValido("112223330001811")).toBe(false);
    expect(cnpjValido("")).toBe(false);
  });
});

describe("Cadastrar cliente: máscara do CNPJ", () => {
  it("formata o CNPJ numérico conforme a digitação", () => {
    expect(mascaraCnpj("1122")).toBe("11.22");
    expect(mascaraCnpj("11222")).toBe("11.222");
    expect(mascaraCnpj("11222333000181")).toBe("11.222.333/0001-81");
  });

  it("corta em 14 caracteres quando sobra digitação", () => {
    expect(mascaraCnpj("11222333000181999")).toBe("11.222.333/0001-81");
  });

  it("formata o CNPJ alfanumérico em maiúsculas", () => {
    expect(mascaraCnpj("12abc34501de35")).toBe("12.ABC.345/01DE-35");
  });

  it("descarta pontuação e espaços digitados", () => {
    expect(mascaraCnpj("11-2233")).toBe("11.223.3");
    expect(mascaraCnpj("11.222.333/0001-81")).toBe("11.222.333/0001-81");
  });
});
