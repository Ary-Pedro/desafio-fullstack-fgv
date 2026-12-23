import { expect, type APIRequestContext, type APIResponse } from "@playwright/test";
import { cnpjNovo } from "./formato";

// Prepara dados direto na API, para cada teste começar do estado de que precisa.
export const API = "http://localhost:5080";

export type Cliente = { codCliente: number; cnpj: string; nome: string; email: string };
export type Produto = { codProduto: number; nome: string; preco: number; estoque: number };
export type Pedido = {
  codPedido: number;
  valorTotal: number;
  itens: { codProduto: number; nomeProduto: string; quantidade: number; precoUnitario: number; subtotal: number }[];
};


export async function criarClienteApi(
  request: APIRequestContext,
  cnpj: string = cnpjNovo(),
  nome: string = `Cliente ${cnpj.slice(-4)}`,
): Promise<Cliente> {
  const r = await request.post(`${API}/api/clientes`, {
    data: { cnpj, nome, email: `contato${cnpj.slice(-6)}@exemplo.com.br` },
  });
  expect(r.status(), await r.text()).toBe(201);
  return r.json();
}

export async function criarProdutoApi(
  request: APIRequestContext,
  nome: string,
  preco: number,
  estoque: number,
): Promise<Produto> {
  const r = await request.post(`${API}/api/produtos`, { data: { nome, preco, estoque } });
  expect(r.status(), await r.text()).toBe(201);
  return r.json();
}

export async function criarPedidoApi(request: APIRequestContext, cnpj: string): Promise<Pedido> {
  const r = await request.post(`${API}/api/pedidos`, { data: { cnpj } });
  expect(r.status(), await r.text()).toBe(201);
  return r.json();
}

export function incluirItemApi(
  request: APIRequestContext,
  codPedido: number,
  codProduto: number,
  quantidade: number,
): Promise<APIResponse> {
  return request.post(`${API}/api/pedidos/${codPedido}/itens`, { data: { codProduto, quantidade } });
}

export async function pedidoDoClienteApi(request: APIRequestContext, cnpj: string): Promise<number> {
  const clientes = (await (await request.get(`${API}/api/clientes`)).json()) as Cliente[];
  const cliente = clientes.find((c) => c.cnpj === cnpj);
  expect(cliente, `cliente ${cnpj} cadastrado`).toBeDefined();
  const pagina = await (await request.get(`${API}/api/pedidos?codCliente=${cliente!.codCliente}`)).json();
  expect(pagina.itens.length, "pedido do cliente").toBeGreaterThan(0);
  return pagina.itens[0].codPedido as number;
}

/** Pedido vazio de um cliente novo. */
export async function criarPedidoNovo(request: APIRequestContext): Promise<Pedido> {
  return criarPedidoApi(request, (await criarClienteApi(request)).cnpj);
}
