import { expect, type APIRequestContext } from "@playwright/test";
import { API } from "./api";

export type Recusa = {
  metodo: "get" | "post" | "put" | "delete";
  rota: string;
  corpo?: unknown;
  cabecalhos?: Record<string, string>;
  status: number;
  mensagem: string;
};

/** Confere o status, o formato do erro e a mensagem que a pessoa lê. */
export async function esperarRecusa(request: APIRequestContext, { metodo, rota, corpo, cabecalhos, status, mensagem }: Recusa) {
  const r = await request[metodo](`${API}${rota}`, { data: corpo, headers: cabecalhos });
  expect(r.status(), await r.text()).toBe(status);
  expect(r.headers()["content-type"]).toContain("application/problem+json");
  const erro: { title: string; detail?: string; errors?: Record<string, string[]> } = await r.json();
  expect(erro.detail ?? Object.values(erro.errors ?? {})[0]?.[0] ?? erro.title).toBe(mensagem);
}
