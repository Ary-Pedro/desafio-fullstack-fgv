import type { Cliente, FiltroPedidos, Pagina, Pedido, PedidoResumo, Produto } from "./types";

const URL_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5080";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function mensagemDeErro(erro: unknown): string {
  return erro instanceof Error ? erro.message : "Erro inesperado.";
}

type CorpoErro = { detail?: string; title?: string; errors?: Record<string, string[]> };

function mensagemDe(corpo: CorpoErro | null): string {
  if (corpo?.detail) return corpo.detail;
  const primeiro = corpo?.errors && Object.values(corpo.errors)[0]?.[0];
  return primeiro ?? corpo?.title ?? "Erro inesperado.";
}

async function requisitar<T>(caminho: string, init?: RequestInit): Promise<T> {
  let resposta: Response;
  try {
    resposta = await fetch(URL_BASE + caminho, {
      ...init,
      headers: { "Content-Type": "application/json" },
    });
  } catch (erro) {
    if (erro instanceof DOMException && erro.name === "AbortError") throw erro;
    throw new ApiError(0, "Não foi possível falar com a API.");
  }
  if (!resposta.ok) {
    const corpo: CorpoErro | null = await resposta.json().catch(() => null);
    throw new ApiError(resposta.status, mensagemDe(corpo));
  }
  return resposta.json();
}

const enviar = (metodo: string, corpo: unknown) => ({ method: metodo, body: JSON.stringify(corpo) });

export const api = {
  listarClientes: (signal?: AbortSignal) => requisitar<Cliente[]>("/api/clientes", { signal }),
  criarCliente: (dados: { cnpj: string; nome: string; email: string }) =>
    requisitar<Cliente>("/api/clientes", enviar("POST", dados)),

  listarProdutos: (signal?: AbortSignal) => requisitar<Produto[]>("/api/produtos", { signal }),
  criarProduto: (dados: { nome: string; preco: number; estoque: number }) =>
    requisitar<Produto>("/api/produtos", enviar("POST", dados)),

  listarPedidos: (filtro: FiltroPedidos, signal?: AbortSignal) => {
    const params = new URLSearchParams();
    Object.entries(filtro).forEach(([chave, valor]) => {
      if (valor !== undefined && valor !== "") params.set(chave, String(valor));
    });
    return requisitar<Pagina<PedidoResumo>>(`/api/pedidos?${params}`, { signal });
  },
  obterPedido: (id: number, signal?: AbortSignal) => requisitar<Pedido>(`/api/pedidos/${id}`, { signal }),
  criarPedido: (cnpj: string) => requisitar<Pedido>("/api/pedidos", enviar("POST", { cnpj })),

  adicionarItem: (id: number, codProduto: number, quantidade: number) =>
    requisitar<Pedido>(`/api/pedidos/${id}/itens`, enviar("POST", { codProduto, quantidade })),
  alterarItem: (id: number, codProduto: number, quantidade: number, precoUnitario: number) =>
    requisitar<Pedido>(`/api/pedidos/${id}/itens/${codProduto}`, enviar("PUT", { quantidade, precoUnitario })),
  removerItem: (id: number, codProduto: number) =>
    requisitar<Pedido>(`/api/pedidos/${id}/itens/${codProduto}`, { method: "DELETE" }),
};
