import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Erro from "@/app/error";
import Raiz from "@/app/layout";
import NaoEncontrado from "@/app/not-found";
import Inicial from "@/app/page";
import NovoCliente from "@/app/clientes/novo/page";
import NovoProduto from "@/app/produtos/novo/page";
import PaginaPedido from "@/app/pedidos/[id]/page";
import PaginaEditar from "@/app/pedidos/[id]/editar/page";
import { chamadas, mockFetch, pedidoBase, renderizar, resposta, paginaDe, resumoPedido } from "../apoio";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
vi.mock("next/font/google", () => ({ Google_Sans_Flex: () => ({ variable: "--font-fonte", className: "" }) }));

const params = (id: string) => ({ params: Promise.resolve({ id }) });

describe("Configuração do Next", () => {
  it("publicar na Vercel sem o endereço da API interrompe o build", async () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
    await expect(import("../../next.config")).rejects.toThrow("Defina NEXT_PUBLIC_API_URL");
    vi.unstubAllEnvs();
  });
});

describe("Página inicial: pedidos", () => {
  it("abre a lista de pedidos com os pedidos do servidor", async () => {
    mockFetch(() => resposta(paginaDe([resumoPedido])));
    renderizar(<Inicial />);
    expect(await screen.findByRole("link", { name: "Pedido 7" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Pedidos" })).toBeInTheDocument();
  });
});

describe("Ver o pedido: rotas com id", () => {
  it("id que não é inteiro positivo vai para não encontrado", async () => {
    for (const id of ["abc", "0", "-1", "1.5", "1e0", "0x10"]) {
      await expect(PaginaPedido(params(id))).rejects.toThrow("NEXT_NOT_FOUND");
      await expect(PaginaEditar(params(id))).rejects.toThrow("NEXT_NOT_FOUND");
    }
  });

  it("id válido carrega o detalhe do pedido", async () => {
    const fetchFalso = mockFetch(() => resposta(pedidoBase()));
    renderizar(await PaginaPedido(params("7")));
    expect(await screen.findByRole("heading", { name: "Pedido 7" })).toBeInTheDocument();
    expect(String(chamadas(fetchFalso, "GET", "/api/pedidos/7")[0][0])).toMatch(/\/api\/pedidos\/7$/);
  });
});

describe("Editar pedido: rota com id", () => {
  it("id válido abre a tela de edição", async () => {
    mockFetch((url) => (url.includes("/api/produtos?") ? resposta(paginaDe([])) : resposta(pedidoBase())));
    renderizar(await PaginaEditar(params("7")));
    expect(await screen.findByRole("heading", { name: "Editar pedido 7" })).toBeInTheDocument();
  });
});

describe("páginas de cadastro", () => {
  it("cadastro de cliente tem a própria rota", () => {
    renderizar(<NovoCliente />);
    expect(screen.getByRole("heading", { name: "Novo cliente" })).toBeInTheDocument();
  });

  it("cadastro de produto tem a própria rota", async () => {
    mockFetch(() => resposta(paginaDe([])));
    renderizar(await NovoProduto({ searchParams: Promise.resolve({ busca: ["ignorada"] }) }));
    expect(screen.getByRole("heading", { name: "Novo produto" })).toBeInTheDocument();
  });
});

describe("páginas de erro e de rota inexistente", () => {
  it("rota inexistente mostra a mensagem e volta para pedidos", () => {
    renderizar(<NaoEncontrado />);
    expect(screen.getByRole("heading", { name: "Página não encontrada" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voltar para pedidos" })).toHaveAttribute("href", "/");
  });

  it("erro inesperado mostra a mensagem e Tentar novamente chama reset", async () => {
    const usuario = userEvent.setup();
    const reset = vi.fn();
    renderizar(<Erro error={new Error("quebrou")} reset={reset} />);
    expect(screen.getByRole("heading", { name: "Algo deu errado" })).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(reset).toHaveBeenCalledTimes(1);
  });
});

describe("layout raiz", () => {
  it("mostra o menu, o conteúdo da página e o aviso de projeto na base", () => {
    // O layout declara <html> e <body>; aqui é montado dentro de um div de teste, então o aviso do React é esperado.
    const erros = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      render(
        <Raiz>
          <p>conteúdo da página</p>
        </Raiz>,
      );
      expect(screen.getByRole("navigation", { name: "Principal" })).toBeInTheDocument();
      expect(screen.getByText("conteúdo da página")).toBeInTheDocument();
      expect(screen.getAllByText("Projeto de candidatura. Não é um sistema oficial da FGV.")).not.toHaveLength(0);
      expect(screen.getByRole("link", { name: "FGV Conhecimento: ir para os pedidos" })).toHaveAttribute("href", "/");
    } finally {
      erros.mockRestore();
    }
  });
});
