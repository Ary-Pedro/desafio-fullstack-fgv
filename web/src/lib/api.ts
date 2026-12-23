import type { Cliente, ConsultaPaginada, FiltroPedidos, Pagina, Pedido, PedidoResumo, Produto } from "./types";

// Toda chamada à API passa por este arquivo. As telas não precisam saber o endereço nem o formato dos erros.
const URL_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5080";

// Guarda o status da resposta, para a tela tratar casos como 404 (cliente sem cadastro) e 409 (CNPJ repetido).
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

// A API envia os erros de regra em `detail` e os de preenchimento em `errors`. Destes, mostra só o primeiro.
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
      // Só envia este cabeçalho quando há corpo. Em uma consulta, ele faria o navegador mandar uma requisição extra antes (preflight).
      headers: init?.body ? { "Content-Type": "application/json" } : undefined,
    });
  } catch (erro) {
    // Requisição cancelada não é falha de conexão: a pessoa mudou a busca ou saiu da tela.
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

// Só os parâmetros preenchidos entram no endereço.
function consulta(parametros: object) {
  const preenchidos = Object.entries(parametros)
    .filter(([, valor]) => valor !== undefined && valor !== "")
    .map(([chave, valor]) => [chave, String(valor)]);
  return new URLSearchParams(preenchidos).toString();
}

export const api = {
  listarClientes: (parametros: ConsultaPaginada, signal?: AbortSignal) =>
    requisitar<Pagina<Cliente>>(`/api/clientes?${consulta(parametros)}`, { signal }),
  obterCliente: (id: number, signal?: AbortSignal) => requisitar<Cliente>(`/api/clientes/${id}`, { signal }),
  criarCliente: (dados: { cnpj: string; nome: string; email: string }) =>
    requisitar<Cliente>("/api/clientes", enviar("POST", dados)),

  listarProdutos: (parametros: ConsultaPaginada, signal?: AbortSignal) =>
    requisitar<Pagina<Produto>>(`/api/produtos?${consulta(parametros)}`, { signal }),
  darEntrada: (codProduto: number, quantidade: number) =>
    requisitar<Produto>(`/api/produtos/${codProduto}/estoque`, enviar("POST", { quantidade })),
  criarProduto: (dados: { nome: string; preco: number; estoque: number }) =>
    requisitar<Produto>("/api/produtos", enviar("POST", dados)),

  listarPedidos: (filtro: FiltroPedidos, signal?: AbortSignal) =>
    requisitar<Pagina<PedidoResumo>>(`/api/pedidos?${consulta(filtro)}`, { signal }),
  obterPedido: (id: number, signal?: AbortSignal) => requisitar<Pedido>(`/api/pedidos/${id}`, { signal }),
  criarPedido: (cnpj: string) => requisitar<Pedido>("/api/pedidos", enviar("POST", { cnpj })),

  adicionarItem: (id: number, codProduto: number, quantidade: number) =>
    requisitar<Pedido>(`/api/pedidos/${id}/itens`, enviar("POST", { codProduto, quantidade })),
  alterarItem: (id: number, codProduto: number, quantidade: number, precoUnitario: number) =>
    requisitar<Pedido>(`/api/pedidos/${id}/itens/${codProduto}`, enviar("PUT", { quantidade, precoUnitario })),
  removerItem: (id: number, codProduto: number) =>
    requisitar<Pedido>(`/api/pedidos/${id}/itens/${codProduto}`, { method: "DELETE" }),
};
