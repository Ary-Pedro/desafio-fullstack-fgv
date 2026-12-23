import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FiltrosPedidos } from "@/components/lista/FiltrosPedidos";
import { NovoPedidoModal } from "@/components/lista/NovoPedidoModal";
import { TabelaPedidos } from "@/components/lista/TabelaPedidos";
import { TelaPedidos } from "@/components/telas/TelaPedidos";
import { ToastProvider } from "@/components/ui/ToastProvider";
import type { Cliente } from "@/lib/types";
import {
  adiado,
  chamadas,
  cliente,
  corpoDa,
  joao,
  mockFetch,
  pagina,
  paginaDe,
  pedidoBase,
  problema,
  renderizar,
  resposta,
  resumoPedido,
} from "../apoio";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

const clientes: Cliente[] = [cliente, joao];

describe("Abrir pedido: NovoPedidoModal", () => {
  const abrir = (aoFechar = vi.fn()) => renderizar(<NovoPedidoModal aberto aoFechar={aoFechar} />);
  const preencher = async (usuario: ReturnType<typeof userEvent.setup>, cnpj: string) =>
    usuario.type(screen.getByLabelText("CNPJ do cliente"), cnpj);

  it("abre o pedido com CNPJ cadastrado, avisa e leva à edição", async () => {
    const usuario = userEvent.setup();
    const aoFechar = vi.fn();
    const fetchFalso = mockFetch(() => resposta(pedidoBase({ codPedido: 42 }), 201));
    abrir(aoFechar);

    await preencher(usuario, "11222333000181");
    await usuario.click(screen.getByRole("button", { name: "Abrir pedido" }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/pedidos/42/editar"));
    expect(corpoDa(chamadas(fetchFalso, "POST", "/api/pedidos")[0])).toEqual({ cnpj: "11.222.333/0001-81" });
    expect(aoFechar).toHaveBeenCalled();
    expect(await screen.findByText("Pedido aberto.")).toBeInTheDocument();
  });

  it("não fecha enquanto o pedido está sendo aberto", async () => {
    const usuario = userEvent.setup();
    const espera = adiado();
    const aoFechar = vi.fn();
    mockFetch(() => espera.promessa);
    abrir(aoFechar);

    await preencher(usuario, "11222333000181{Enter}");
    await usuario.click(screen.getByRole("button", { name: "Cancelar" }));
    await usuario.click(screen.getByRole("button", { name: "Fechar" }));
    expect(aoFechar).not.toHaveBeenCalled();

    espera.resolver(resposta(pedidoBase({ codPedido: 43 }), 201));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/pedidos/43/editar"));
  });

  it("CNPJ não cadastrado (404) mostra o erro e o link para cadastrar o cliente", async () => {
    const usuario = userEvent.setup();
    mockFetch(() => problema(404, "Cliente não cadastrado."));
    abrir();

    await preencher(usuario, "11222333000181");
    await usuario.click(screen.getByRole("button", { name: "Abrir pedido" }));

    expect(await screen.findByText("Cliente não cadastrado.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "cadastrar cliente" })).toHaveAttribute("href", "/clientes/novo");
    expect(push).not.toHaveBeenCalled();
  });

  it("CNPJ inválido mostra o erro e não chama a API", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = mockFetch(() => resposta(pedidoBase(), 201));
    abrir();

    await preencher(usuario, "11222333000180");
    await usuario.click(screen.getByRole("button", { name: "Abrir pedido" }));

    expect(await screen.findByText("CNPJ inválido.")).toBeInTheDocument();
    expect(fetchFalso).not.toHaveBeenCalled();
  });

  it("API fora do ar mostra o erro no campo, sem o link de cadastro", async () => {
    const usuario = userEvent.setup();
    mockFetch(() => {
      throw new TypeError("Failed to fetch");
    });
    abrir();

    await preencher(usuario, "11222333000181");
    await usuario.click(screen.getByRole("button", { name: "Abrir pedido" }));

    expect(await screen.findByText("Não foi possível falar com a API.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "cadastrar cliente" })).not.toBeInTheDocument();
  });

  it("Cancelar fecha sem criar pedido e limpa o CNPJ digitado", async () => {
    const usuario = userEvent.setup();
    const aoFechar = vi.fn();
    const fetchFalso = mockFetch(() => resposta(pedidoBase(), 201));
    abrir(aoFechar);

    await preencher(usuario, "11222333000181");
    await usuario.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(aoFechar).toHaveBeenCalledTimes(1);
    expect(fetchFalso).not.toHaveBeenCalled();
    expect(screen.getByLabelText("CNPJ do cliente")).toHaveValue("");
  });

  it("tecla Escape (evento cancel do dialog) fecha o modal", () => {
    const aoFechar = vi.fn();
    abrir(aoFechar);
    const dialog = screen.getByRole("dialog", { name: "Novo pedido" });
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  it("clique duplo em Abrir pedido cria um pedido só", async () => {
    const usuario = userEvent.setup();
    const espera = adiado();
    const fetchFalso = mockFetch(() => espera.promessa);
    abrir();

    await preencher(usuario, "11222333000181");
    await usuario.dblClick(screen.getByRole("button", { name: "Abrir pedido" }));
    await waitFor(() => expect(fetchFalso).toHaveBeenCalled());
    espera.resolver(resposta(pedidoBase({ codPedido: 42 }), 201));

    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(chamadas(fetchFalso, "POST")).toHaveLength(1);
  });
});

describe("Consultar pedidos: FiltrosPedidos", () => {
  it("data inicial e data final avisam a mudança com o valor novo", () => {
    const aoMudar = vi.fn();
    renderizar(<FiltrosPedidos filtro={{ page: 1 }} aoMudar={aoMudar} aoLimpar={vi.fn()} />);

    fireEvent.change(screen.getByLabelText("Data inicial"), { target: { value: "2026-05-01" } });
    expect(aoMudar).toHaveBeenLastCalledWith({ dataInicio: "2026-05-01" });

    fireEvent.change(screen.getByLabelText("Data final"), { target: { value: "2026-05-31" } });
    expect(aoMudar).toHaveBeenLastCalledWith({ dataFim: "2026-05-31" });
  });

  it("mostra o erro de período invertido no campo de data inicial", () => {
    renderizar(
      <FiltrosPedidos
        filtro={{ page: 1, dataInicio: "2026-05-10", dataFim: "2026-05-01" }}
       
        erroPeriodo="Data inicial maior que a data final."
        aoMudar={vi.fn()}
        aoLimpar={vi.fn()}
      />,
    );
    expect(screen.getByText("Data inicial maior que a data final.")).toBeInTheDocument();
    expect(screen.getByLabelText("Data inicial")).toHaveAttribute("aria-invalid", "true");
  });

  it("Limpar filtros só responde quando há algum filtro e chama aoLimpar", async () => {
    const usuario = userEvent.setup();
    const aoLimpar = vi.fn();
    const { rerender } = renderizar(
      <FiltrosPedidos filtro={{ page: 1 }} aoMudar={vi.fn()} aoLimpar={aoLimpar} />,
    );
    await usuario.click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(aoLimpar).not.toHaveBeenCalled();

    rerender(
      <FiltrosPedidos filtro={{ page: 1, codCliente: 1 }} aoMudar={vi.fn()} aoLimpar={aoLimpar} />,
    );
    await usuario.click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(aoLimpar).toHaveBeenCalledTimes(1);
  });

  it("escolher um cliente no seletor avisa o código dele", async () => {
    const usuario = userEvent.setup();
    const aoMudar = vi.fn();
    mockFetch(() => resposta(pagina(clientes, 2, 1, 8)));
    renderizar(<FiltrosPedidos filtro={{ page: 1 }} aoMudar={aoMudar} aoLimpar={vi.fn()} />);

    await usuario.click(screen.getByRole("button", { name: /Cliente/ }));
    await usuario.click(await screen.findByRole("option", { name: /João Mendes/ }));

    expect(aoMudar).toHaveBeenCalledWith({ codCliente: 2 });
  });

  it("filtro que veio do endereço mostra o nome do cliente", async () => {
    const fetchFalso = mockFetch(() => resposta(joao));
    renderizar(<FiltrosPedidos filtro={{ page: 1, codCliente: 2 }} aoMudar={vi.fn()} aoLimpar={vi.fn()} />);
    expect(await screen.findByRole("button", { name: /João Mendes/ })).toBeInTheDocument();
    expect(String(fetchFalso.mock.calls[0][0])).toMatch(/\/api\/clientes\/2$/);
  });

  it("cliente do filtro que não existe mostra o erro sob o seletor", async () => {
    mockFetch(() => problema(404, "Cliente não encontrado."));
    renderizar(<FiltrosPedidos filtro={{ page: 1, codCliente: 9 }} aoMudar={vi.fn()} aoLimpar={vi.fn()} />);
    expect(await screen.findByText("Cliente não encontrado.")).toBeInTheDocument();
  });
});

describe("TabelaPedidos", () => {
  it("mostra pedido, cliente, CNPJ mascarado, data e valor formatados", () => {
    renderizar(
      <TabelaPedidos pagina={paginaDe([resumoPedido], 1)} aoMudarPagina={vi.fn()} />,
    );
    expect(screen.getByRole("link", { name: "Pedido 7" })).toHaveAttribute("href", "/pedidos/7");
    expect(screen.getByText("Ana Ltda")).toBeInTheDocument();
    expect(screen.getByText("11.222.333/0001-81")).toBeInTheDocument();
    expect(screen.getByText("05/05/2026")).toBeInTheDocument();
    expect(screen.getByText(/R\$\s2\.500,00/)).toBeInTheDocument();
  });

  it("mostra página e total no plural", () => {
    renderizar(<TabelaPedidos pagina={paginaDe([resumoPedido], 21, 1, 10)} aoMudarPagina={vi.fn()} />);
    expect(screen.getByText("Página 1 de 3 · 21 pedidos")).toBeInTheDocument();
  });

  it("um pedido só usa o singular", () => {
    renderizar(<TabelaPedidos pagina={paginaDe([resumoPedido], 1)} aoMudarPagina={vi.fn()} />);
    expect(screen.getByText("Página 1 de 1 · 1 pedido")).toBeInTheDocument();
  });

  it("Anterior fica desativado na primeira página e Próxima pede a página seguinte", async () => {
    const usuario = userEvent.setup();
    const aoMudarPagina = vi.fn();
    renderizar(<TabelaPedidos pagina={paginaDe([resumoPedido], 21, 1, 10)} aoMudarPagina={aoMudarPagina} />);

    await usuario.click(screen.getByRole("button", { name: "Anterior" }));
    expect(aoMudarPagina).not.toHaveBeenCalled();

    await usuario.click(screen.getByRole("button", { name: "Próxima" }));
    expect(aoMudarPagina).toHaveBeenCalledWith(2);
  });

  it("Próxima fica desativada na última página e Anterior volta uma", async () => {
    const usuario = userEvent.setup();
    const aoMudarPagina = vi.fn();
    renderizar(<TabelaPedidos pagina={paginaDe([resumoPedido], 21, 3, 10)} aoMudarPagina={aoMudarPagina} />);

    await usuario.click(screen.getByRole("button", { name: "Próxima" }));
    expect(aoMudarPagina).not.toHaveBeenCalled();

    await usuario.click(screen.getByRole("button", { name: "Anterior" }));
    expect(aoMudarPagina).toHaveBeenCalledWith(2);
  });

  it("clicar na linha abre o pedido", async () => {
    const usuario = userEvent.setup();
    renderizar(<TabelaPedidos pagina={paginaDe([resumoPedido])} aoMudarPagina={vi.fn()} />);
    await usuario.click(screen.getByText("Ana Ltda"));
    expect(push).toHaveBeenCalledWith("/pedidos/7");
  });

  it("clicar no link do pedido não dispara a navegação da linha", async () => {
    const usuario = userEvent.setup();
    renderizar(<TabelaPedidos pagina={paginaDe([resumoPedido])} aoMudarPagina={vi.fn()} />);
    const link = screen.getByRole("link", { name: "Pedido 7" });
    // jsdom não navega; o preventDefault só evita o aviso "navigation not implemented".
    link.addEventListener("click", (e) => e.preventDefault());
    await usuario.click(link);
    expect(push).not.toHaveBeenCalled();
  });
});

describe("Consultar pedidos: TelaPedidos", () => {
  const rotas = (pedidos = paginaDe([resumoPedido])) =>
    mockFetch((url) => {
      if (url.includes("/api/clientes?")) return resposta(pagina(clientes, 2, 1, 8));
      if (url.includes("/api/clientes/")) return resposta(joao);
      if (url.includes("/api/pedidos?")) return resposta(pedidos);
      return problema(599, `rota não mockada: ${url}`);
    });

  it("lista os pedidos ao abrir, sem filtro e na página 1", async () => {
    const fetchFalso = rotas();
    renderizar(<TelaPedidos />);
    expect(await screen.findByRole("link", { name: "Pedido 7" })).toBeInTheDocument();
    const url = String(chamadas(fetchFalso, "GET", "/api/pedidos?")[0][0]);
    expect(url).toMatch(/\?page=1$/);
  });

  it("mostra Carregando enquanto a lista não chega", () => {
    mockFetch(() => new Promise(() => {}));
    renderizar(<TelaPedidos />);
    expect(screen.getByText("Carregando…")).toBeInTheDocument();
  });

  it("sem pedidos mostra a mensagem e o botão para abrir o primeiro", async () => {
    rotas(paginaDe([], 0));
    renderizar(<TelaPedidos />);
    expect(await screen.findByText("Nenhum pedido neste filtro. Use Novo pedido para abrir o primeiro.")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Novo pedido" })).toHaveLength(2);
  });

  it("erro da API aparece como alerta na tela", async () => {
    mockFetch(() => problema(500, "Falha ao listar."));
    renderizar(<TelaPedidos />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Falha ao listar.");
  });

  it("filtrar por cliente envia o código e volta à página 1", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = rotas();
    renderizar(<TelaPedidos />);
    await screen.findByRole("link", { name: "Pedido 7" });

    await usuario.click(screen.getByRole("button", { name: /Cliente/ }));
    await usuario.click(await screen.findByRole("option", { name: /João Mendes/ }));

    await waitFor(() => expect(chamadas(fetchFalso, "GET", "codCliente=2")).not.toHaveLength(0));
    expect(String(chamadas(fetchFalso, "GET", "codCliente=2").at(-1)?.[0])).toMatch(/page=1/);
  });

  it("período invertido não busca e mostra o aviso no lugar da lista", async () => {
    const fetchFalso = rotas();
    renderizar(<TelaPedidos />);
    await screen.findByRole("link", { name: "Pedido 7" });

    fireEvent.change(screen.getByLabelText("Data inicial"), { target: { value: "2026-05-10" } });
    fireEvent.change(screen.getByLabelText("Data final"), { target: { value: "2026-05-01" } });

    expect(await screen.findByText("Data inicial maior que a data final.")).toBeInTheDocument();
    expect(screen.queryByText("Nenhum pedido neste filtro. Use Novo pedido para abrir o primeiro.")).not.toBeInTheDocument();
    expect(chamadas(fetchFalso, "GET", "dataFim=2026-05-01")).toHaveLength(0);
  });

  it("Limpar filtros volta a buscar sem os filtros anteriores", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = rotas();
    renderizar(<TelaPedidos />);
    await screen.findByRole("link", { name: "Pedido 7" });

    fireEvent.change(screen.getByLabelText("Data inicial"), { target: { value: "2026-05-01" } });
    await waitFor(() => expect(chamadas(fetchFalso, "GET", "dataInicio=2026-05-01").length).toBeGreaterThan(0));
    await usuario.click(screen.getByRole("button", { name: "Limpar filtros" }));

    await waitFor(() => {
      const ultima = String(fetchFalso.mock.calls.at(-1)?.[0]);
      expect(ultima).not.toContain("dataInicio");
    });
  });

  it("Próxima página pede a página seguinte", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = rotas(paginaDe([resumoPedido], 21, 1, 10));
    renderizar(<TelaPedidos />);
    await screen.findByRole("link", { name: "Pedido 7" });

    await usuario.click(screen.getByRole("button", { name: "Próxima" }));

    await waitFor(() => expect(chamadas(fetchFalso, "GET", "page=2")).not.toHaveLength(0));
  });

  it("trocar de página pelo teclado mantém o foco no botão, até na última", async () => {
    const usuario = userEvent.setup();
    mockFetch((url) => resposta(paginaDe([resumoPedido], 21, url.includes("page=2") ? 2 : 1, 20)));
    renderizar(<TelaPedidos />);
    const proxima = await screen.findByRole("button", { name: "Próxima" });

    proxima.focus();
    await usuario.keyboard("{Enter}");

    expect(await screen.findByText(/Página 2 de 2/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Próxima" })).toHaveFocus();
  });

  it("página além do fim oferece voltar à primeira", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = mockFetch((url) => resposta(url.includes("page=9") ? paginaDe([], 21, 9, 20) : paginaDe([resumoPedido], 21, 1, 20)));
    window.history.replaceState(null, "", "/?page=9");
    renderizar(<TelaPedidos />);
    expect(await screen.findByText("Esta página não existe mais.")).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Ir para a primeira página" }));

    expect(await screen.findByRole("link", { name: "Pedido 7" })).toBeInTheDocument();
    expect(chamadas(fetchFalso, "GET", "page=1")).toHaveLength(1);
  });

  it("o botão Novo pedido do topo abre o modal", async () => {
    const usuario = userEvent.setup();
    rotas();
    renderizar(<TelaPedidos />);
    await screen.findByRole("link", { name: "Pedido 7" });

    await usuario.click(screen.getAllByRole("button", { name: "Novo pedido" })[0]);

    expect(screen.getByRole("dialog", { name: "Novo pedido" })).toHaveAttribute("open");
  });

  it("erro ao buscar clientes aparece na lista suspensa", async () => {
    const usuario = userEvent.setup();
    mockFetch((url) => (url.includes("/api/clientes?") ? problema(500, "Clientes indisponíveis.") : resposta(paginaDe([resumoPedido]))));
    renderizar(<TelaPedidos />);
    await usuario.click(screen.getByRole("button", { name: /Cliente/ }));
    expect(await screen.findByText("Clientes indisponíveis.")).toBeInTheDocument();
  });

  it("o filtro fica no endereço e é retomado ao voltar", async () => {
    const fetchFalso = rotas();
    window.history.replaceState(null, "", "/?dataInicio=2026-05-01&codCliente=2");
    renderizar(<TelaPedidos />);
    expect(await screen.findByRole("button", { name: /João Mendes/ })).toBeInTheDocument();
    expect(screen.getByLabelText("Data inicial")).toHaveValue("2026-05-01");
    await waitFor(() => expect(chamadas(fetchFalso, "GET", "codCliente=2")).not.toHaveLength(0));

    fireEvent.change(screen.getByLabelText("Data final"), { target: { value: "2026-05-31" } });
    expect(window.location.search).toBe("?dataInicio=2026-05-01&dataFim=2026-05-31&codCliente=2");
  });

  it("quando o endereço muda fora dos filtros, a lista acompanha", async () => {
    const fetchFalso = rotas();
    window.history.replaceState(null, "", "/?codCliente=2");
    const { rerender } = renderizar(<TelaPedidos />);
    fireEvent.change(screen.getByLabelText("Data inicial"), { target: { value: "2026-05-01" } });
    expect(window.location.search).toBe("?dataInicio=2026-05-01&codCliente=2");

    window.history.replaceState(null, "", "/");
    rerender(<ToastProvider><TelaPedidos /></ToastProvider>);

    expect(screen.getByLabelText("Data inicial")).toHaveValue("");
    expect(screen.getByRole("button", { name: /Todos os clientes/ })).toBeInTheDocument();
    await waitFor(() => expect(String(chamadas(fetchFalso, "GET", "/api/pedidos?").at(-1)?.[0])).toMatch(/\?page=1$/));
  });

  it("a linha de pedido dentro da lista mostra o cliente", async () => {
    rotas();
    renderizar(<TelaPedidos />);
    const tabela = await screen.findByRole("link", { name: "Pedido 7" });
    expect(within(tabela.closest("tr") as HTMLElement).getByText("Ana Ltda")).toBeInTheDocument();
  });
});
