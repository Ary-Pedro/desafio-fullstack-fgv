import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SelecaoComBusca, type Opcao } from "@/components/ui/SelecaoComBusca";
import type { ConsultaPaginada } from "@/lib/types";
import { pagina, renderizar } from "../apoio";

const nomes = ["Ana Ltda", "João Mendes", ...Array.from({ length: 9 }, (_, i) => `Cliente ${i + 1}`)];
const opcoes: Opcao[] = nomes.map((rotulo, i) => ({ valor: i + 1, rotulo, detalhe: `CNPJ ${i + 1}` }));

// Faz o papel da API: filtra pelo nome e devolve a página pedida.
const servidor = () =>
  vi.fn(async ({ busca, page, pageSize }: ConsultaPaginada) => {
    const achadas = opcoes.filter((o) => o.rotulo.toLowerCase().includes(busca.toLowerCase()));
    return pagina(achadas.slice((page - 1) * pageSize, page * pageSize), achadas.length, page, pageSize);
  });

function montar(props: { valor?: number; rotuloEscolhido?: string; erro?: string; buscar?: ReturnType<typeof servidor> } = {}) {
  const aoMudar = vi.fn();
  const buscar = props.buscar ?? servidor();
  renderizar(
    <SelecaoComBusca
      label="Cliente"
      rotuloTodos="Todos os clientes"
      nadaEncontrado="Nenhum cliente encontrado."
      dicaBusca="Buscar por nome ou CNPJ"
      buscar={buscar}
      valor={props.valor}
      rotuloEscolhido={props.rotuloEscolhido}
      erro={props.erro}
      aoMudar={aoMudar}
    />,
  );
  return { aoMudar, buscar };
}

async function abrir(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.click(screen.getByRole("button", { name: /^Cliente/ }));
  await screen.findByRole("option", { name: /Ana Ltda/ });
  return screen.getByRole("combobox", { name: "Buscar em Cliente" });
}

const opcao = (nome: RegExp | string) => screen.getByRole("option", { name: nome });

describe("seletor de cliente com busca", () => {
  it("fechado não consulta a API", () => {
    const { buscar } = montar();
    expect(buscar).not.toHaveBeenCalled();
  });

  it("ao abrir mostra Todos e a primeira página, com a contagem", async () => {
    const usuario = userEvent.setup();
    montar();
    await abrir(usuario);

    expect(screen.getAllByRole("option")).toHaveLength(9);
    expect(opcao("Todos os clientes")).toBeInTheDocument();
    expect(screen.getByText("Página 1 de 2 · 11 registros")).toBeInTheDocument();
  });

  it("abre com a opção escolhida já marcada, e Enter a mantém", async () => {
    const usuario = userEvent.setup();
    const { aoMudar } = montar({ valor: 2, rotuloEscolhido: "João Mendes" });
    const busca = await abrir(usuario);
    await waitFor(() => expect(busca).toHaveAttribute("aria-activedescendant", opcao(/João Mendes/).id));
    await usuario.keyboard("{Enter}");
    expect(aoMudar).toHaveBeenCalledWith(2, expect.objectContaining({ rotulo: "João Mendes" }));
  });

  it("Próxima mostra o resto, sem Todos, e mantém o foco na busca", async () => {
    const usuario = userEvent.setup();
    montar();
    const busca = await abrir(usuario);

    await usuario.click(screen.getByRole("button", { name: "Próxima" }));

    expect(await screen.findByRole("option", { name: /Cliente 9/ })).toBeInTheDocument();
    expect(screen.getAllByRole("option")).toHaveLength(3);
    expect(busca).toHaveFocus();
  });

  it("Page Down e Page Up trocam de página pelo teclado, sem passar dos limites", async () => {
    const usuario = userEvent.setup();
    const { buscar } = montar();
    await abrir(usuario);

    await usuario.keyboard("{PageUp}");
    await usuario.keyboard("{PageDown}");
    expect(await screen.findByText("Página 2 de 2 · 11 registros")).toBeInTheDocument();
    await usuario.keyboard("{PageDown}");
    await usuario.keyboard("{PageUp}");
    expect(await screen.findByText("Página 1 de 2 · 11 registros")).toBeInTheDocument();
    expect(buscar.mock.calls.every(([c]) => c.page >= 1 && c.page <= 2)).toBe(true);
  });

  it("digitar consulta a API uma vez, depois da pausa, e volta à primeira página", async () => {
    const usuario = userEvent.setup();
    const { buscar } = montar();
    const busca = await abrir(usuario);
    buscar.mockClear();

    await usuario.type(busca, "joão");

    await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(1));
    expect(opcao(/João Mendes/)).toBeInTheDocument();
    expect(buscar.mock.calls.map(([c]) => c.busca)).toEqual(["joão"]);
    expect(screen.queryByRole("option", { name: "Todos os clientes" })).not.toBeInTheDocument();
  });

  it("busca sem resultado avisa e não mostra opções", async () => {
    const usuario = userEvent.setup();
    montar();
    await usuario.type(await abrir(usuario), "zzz");

    expect(await screen.findByRole("status")).toHaveTextContent("Nenhum cliente encontrado.");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
  });

  it("clicar numa opção escolhe o cliente e fecha a lista", async () => {
    const usuario = userEvent.setup();
    const { aoMudar } = montar();
    await abrir(usuario);

    await usuario.click(opcao(/Ana Ltda/));

    expect(aoMudar).toHaveBeenCalledWith(1, opcoes[0]);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("escolher Todos os clientes devolve undefined", async () => {
    const usuario = userEvent.setup();
    const { aoMudar } = montar({ valor: 2, rotuloEscolhido: "João Mendes" });
    await abrir(usuario);

    await usuario.click(opcao("Todos os clientes"));

    expect(aoMudar).toHaveBeenCalledWith(undefined, undefined);
  });

  it("o botão mostra o cliente escolhido e a opção dele fica marcada", async () => {
    const usuario = userEvent.setup();
    montar({ valor: 2, rotuloEscolhido: "João Mendes" });
    expect(screen.getByRole("button", { name: /João Mendes/ })).toBeInTheDocument();

    await abrir(usuario);
    expect(opcao(/João Mendes/)).toHaveAttribute("aria-selected", "true");
  });

  it("enquanto o nome do escolhido não chega, o botão avisa que está carregando", () => {
    montar({ valor: 2 });
    expect(screen.getByRole("button", { name: /Carregando/ })).toBeInTheDocument();
  });

  it("setas movem a opção ativa, param nas pontas e Enter escolhe", async () => {
    const usuario = userEvent.setup();
    const { aoMudar } = montar();
    const busca = await abrir(usuario);

    await usuario.keyboard("{ArrowUp}");
    expect(busca).toHaveAttribute("aria-activedescendant", opcao("Todos os clientes").id);
    await usuario.keyboard("{ArrowDown}");
    expect(busca).toHaveAttribute("aria-activedescendant", opcao(/Ana Ltda/).id);

    await usuario.keyboard("{Enter}");
    expect(aoMudar).toHaveBeenCalledWith(1, opcoes[0]);
  });

  it("Enter antes da resposta chegar não escolhe um resultado antigo", async () => {
    const usuario = userEvent.setup();
    const { aoMudar } = montar();
    await abrir(usuario);

    await usuario.type(screen.getByRole("combobox", { name: "Buscar em Cliente" }), "zzz{Enter}");

    expect(aoMudar).not.toHaveBeenCalled();
  });

  it("Escape fecha a lista e devolve o foco ao botão, também a partir dos botões de página", async () => {
    const usuario = userEvent.setup();
    montar();
    await abrir(usuario);
    screen.getByRole("button", { name: "Próxima" }).focus();

    await usuario.keyboard("{Escape}");

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Cliente/ })).toHaveFocus();
  });

  it("clicar fora fecha a lista", async () => {
    const usuario = userEvent.setup();
    montar();
    await abrir(usuario);

    await usuario.click(document.body);

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("o erro do campo aparece sob o seletor e é anunciado com ele", () => {
    montar({ erro: "Selecione um cliente." });
    expect(screen.getByText("Selecione um cliente.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Cliente/ })).toHaveAccessibleDescription("Selecione um cliente.");
  });

  it("quando o escolhido não pode ser lido, o botão não fica em Carregando", () => {
    montar({ valor: 99, erro: "Cliente não encontrado." });
    expect(screen.getByRole("button", { name: /Não identificado/ })).toBeInTheDocument();
  });

  it("sem resultado, seta para baixo e Enter não escolhem nada", async () => {
    const usuario = userEvent.setup();
    const { aoMudar } = montar({ valor: 2, rotuloEscolhido: "João Mendes" });
    await usuario.type(await abrir(usuario), "zzz");
    await screen.findByText("Nenhum cliente encontrado.");

    await usuario.keyboard("{ArrowDown}{Enter}");

    expect(aoMudar).not.toHaveBeenCalled();
  });
});
