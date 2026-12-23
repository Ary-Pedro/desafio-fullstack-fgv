import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { vi } from "vitest";
import { ToastProvider } from "@/components/ui/ToastProvider";
import type { Cliente, Pagina, Pedido, PedidoResumo, Produto } from "@/lib/types";

// Renderiza com o Toaster do app, para os avisos aparecerem na tela.
export function renderizar(ui: ReactElement) {
  return render(<ToastProvider>{ui}</ToastProvider>);
}

export function resposta(corpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });
}

// Erro no formato ProblemDetails do ASP.NET, com o `detail` que a API envia.
export function problema(status: number, detail: string): Response {
  return resposta({ type: "https://tools.ietf.org/html/rfc9110", title: "Erro", status, detail }, status);
}

export type Rota = (url: string, init: RequestInit) => Response | Promise<Response>;

// Substitui o fetch durante o teste, para nada sair para a API de verdade.
export function mockFetch(rota: Rota) {
  const fetchFalso = vi.fn(async (url: string | URL | Request, init?: RequestInit) => rota(String(url), init ?? {}));
  vi.stubGlobal("fetch", fetchFalso);
  return fetchFalso;
}

export type FetchFalso = ReturnType<typeof mockFetch>;

// Chamadas feitas ao fetch com o método e um trecho da URL.
export function chamadas(fetchFalso: FetchFalso, metodo: string, trecho = "") {
  return fetchFalso.mock.calls.filter(
    ([url, init]) => (init?.method ?? "GET") === metodo && String(url).includes(trecho),
  );
}

export function corpoDa(chamada: readonly [unknown, RequestInit?]) {
  return JSON.parse(String(chamada[1]?.body));
}

export function adiado<T = Response>() {
  let resolver!: (valor: T) => void;
  const promessa = new Promise<T>((r) => {
    resolver = r;
  });
  return { promessa, resolver };
}

export const cliente: Cliente = {
  codCliente: 1,
  cnpj: "11222333000181",
  nome: "Ana Ltda",
  email: "compras@ana.com.br",
  dataCadastro: "2026-05-01T10:00:00",
};

export const joao: Cliente = { ...cliente, codCliente: 2, cnpj: "12ABC34501DE35", nome: "João Mendes" };

export const produtosBase = (): Produto[] => [
  { codProduto: 10, nome: "Monitor", preco: 1250, estoque: 3 },
  { codProduto: 11, nome: "Teclado", preco: 200, estoque: 0 },
];

// Pedido 7 com 2 monitores. Ainda restam 3 em estoque.
export function pedidoBase(sobrescrever: Partial<Pedido> = {}): Pedido {
  return {
    codPedido: 7,
    cliente,
    dataPedido: "2026-05-05T17:00:00Z",
    valorTotal: 2500,
    itens: [{ codProduto: 10, nomeProduto: "Monitor", quantidade: 2, precoUnitario: 1250, subtotal: 2500, estoque: 3 }],
    ...sobrescrever,
  };
}

// Respostas da tela de edição: pedido 7 e lista de produtos. As mudanças de item são respondidas por `acao`.
// Chamada não prevista devolve 599 com o endereço, para o erro do teste mostrar qual foi.
export function rotasEdicao(acao: Rota = () => resposta(pedidoBase())): Rota {
  return (url, init) => {
    const metodo = init.method ?? "GET";
    if (metodo === "GET" && url.endsWith("/api/pedidos/7")) return resposta(pedidoBase());
    if (metodo === "GET" && url.includes("/api/produtos?")) return resposta(pagina(produtosBase()));
    if (url.includes("/api/pedidos/7/itens")) return acao(url, init);
    return problema(599, `rota não mockada: ${metodo} ${url}`);
  };
}

export function pagina<T>(itens: T[], total = itens.length, page = 1, pageSize = 10): Pagina<T> {
  return { itens, total, page, pageSize };
}

export function paginaDe(itens: PedidoResumo[], total = itens.length, page = 1, pageSize = 10): Pagina<PedidoResumo> {
  return { itens, total, page, pageSize };
}

export const resumoPedido: PedidoResumo = {
  codPedido: 7,
  nomeCliente: "Ana Ltda",
  cnpj: "11222333000181",
  dataPedido: "2026-05-05T17:00:00Z",
  valorTotal: 2500,
};
