import { describe, expect, it } from "vitest";
import { enderecoDoFiltro, filtroDoEndereco } from "@/lib/filtros";

const ler = (endereco: string) => filtroDoEndereco(new URLSearchParams(endereco));

describe("filtro dos pedidos no endereço", () => {
  it("lê os quatro parâmetros", () => {
    expect(ler("dataInicio=2026-05-01&dataFim=2026-05-31&codCliente=2&page=3")).toEqual({
      dataInicio: "2026-05-01",
      dataFim: "2026-05-31",
      codCliente: 2,
      page: 3,
    });
  });

  it("data em dd/mm/aaaa é convertida para aaaa-mm-dd", () => {
    expect(ler("dataInicio=01/05/2026&dataFim=31/05/2026")).toMatchObject({ dataInicio: "2026-05-01", dataFim: "2026-05-31" });
  });

  it("ignora o que não estiver no formato esperado", () => {
    expect(ler("dataInicio=ontem&codCliente=-1&page=0")).toEqual({
      dataInicio: undefined,
      dataFim: undefined,
      codCliente: undefined,
      page: 1,
    });
  });

  it("sem filtro o endereço fica limpo, e a página 1 não aparece", () => {
    expect(enderecoDoFiltro({ page: 1 })).toBe("/");
    expect(enderecoDoFiltro({ page: 2, codCliente: 5 })).toBe("/?codCliente=5&page=2");
  });
});
