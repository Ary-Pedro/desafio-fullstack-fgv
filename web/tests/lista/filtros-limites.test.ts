import { describe, expect, it } from "vitest";
import { filtroDoEndereco } from "@/lib/filtros";

describe("endereço editado à mão", () => {
  it("recusa data com texto antes ou depois", () => {
    expect(filtroDoEndereco({ dataInicio: "x2026-05-01", dataFim: "2026-05-01x" })).toEqual({ dataInicio: undefined, dataFim: undefined, codCliente: undefined, page: 1 });
  });

  it("recusa número com texto depois ou grande demais", () => {
    expect(filtroDoEndereco({ codCliente: "12abc", page: "2x" })).toMatchObject({ codCliente: undefined, page: 1 });
    expect(filtroDoEndereco({ codCliente: "1234567890" }).codCliente).toBeUndefined();
    expect(filtroDoEndereco({ codCliente: "10" }).codCliente).toBe(10);
  });
});
