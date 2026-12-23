import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SelecaoComBusca, type Opcao } from "@/components/ui/SelecaoComBusca";
import { renderizar } from "../apoio";

const opcoes: Opcao[] = [
  { valor: 1, rotulo: "Ana Ltda", detalhe: "11.222.333/0001-81" },
  { valor: 2, rotulo: "João Mendes", detalhe: "12.ABC.345/01DE-35" },
];

const seletor = (props: { valor?: number; erro?: string; aoMudar?: (v: number | undefined) => void } = {}) => {
  const aoMudar = props.aoMudar ?? vi.fn();
  renderizar(
    <SelecaoComBusca
      label="Cliente"
      rotuloTodos="Todos os clientes"
      opcoes={opcoes}
      valor={props.valor}
      erro={props.erro}
      aoMudar={aoMudar}
    />,
  );
  return { aoMudar };
};

const abrir = async (usuario: ReturnType<typeof userEvent.setup>) =>
  usuario.click(screen.getByRole("button", { name: /Cliente/ }));

describe("Consultar pedidos: seletor de cliente com busca", () => {
  it("ao abrir lista Todos os clientes e os clientes com CNPJ", async () => {
    const usuario = userEvent.setup();
    seletor();
    await abrir(usuario);

    expect(screen.getAllByRole("option")).toHaveLength(3);
    expect(screen.getByRole("option", { name: "Todos os clientes" })).toBeInTheDocument();
    expect(screen.getByText("11.222.333/0001-81")).toBeInTheDocument();
  });

  it("busca ignora maiúsculas e acentos", async () => {
    const usuario = userEvent.setup();
    seletor();
    await abrir(usuario);
    await usuario.type(screen.getByRole("combobox", { name: "Buscar em Cliente" }), "joao");

    expect(screen.getAllByRole("option")).toHaveLength(1);
    expect(screen.getByRole("option", { name: /João Mendes/ })).toBeInTheDocument();
  });

  it("busca de CNPJ funciona com e sem pontuação", async () => {
    const usuario = userEvent.setup();
    seletor();
    await abrir(usuario);
    const busca = screen.getByRole("combobox", { name: "Buscar em Cliente" });

    await usuario.type(busca, "11.222");
    expect(screen.getByRole("option", { name: /Ana Ltda/ })).toBeInTheDocument();

    await usuario.clear(busca);
    await usuario.type(busca, "12abc345");
    expect(screen.getByRole("option", { name: /João Mendes/ })).toBeInTheDocument();
  });

  it("busca sem resultado avisa e não mostra opções", async () => {
    const usuario = userEvent.setup();
    seletor();
    await abrir(usuario);
    await usuario.type(screen.getByRole("combobox", { name: "Buscar em Cliente" }), "zzz");

    expect(screen.getByRole("status")).toHaveTextContent("Nenhum cliente encontrado.");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
  });

  it("com texto digitado, Todos os clientes some da lista", async () => {
    const usuario = userEvent.setup();
    seletor();
    await abrir(usuario);
    await usuario.type(screen.getByRole("combobox", { name: "Buscar em Cliente" }), "ana");

    expect(screen.queryByRole("option", { name: "Todos os clientes" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("option")).toHaveLength(1);
  });

  it("clicar numa opção escolhe o cliente e fecha a lista", async () => {
    const usuario = userEvent.setup();
    const { aoMudar } = seletor();
    await abrir(usuario);

    await usuario.click(screen.getByRole("option", { name: /Ana Ltda/ }));

    expect(aoMudar).toHaveBeenCalledWith(1);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("escolher Todos os clientes devolve undefined", async () => {
    const usuario = userEvent.setup();
    const { aoMudar } = seletor({ valor: 2 });
    await abrir(usuario);

    await usuario.click(screen.getByRole("option", { name: "Todos os clientes" }));

    expect(aoMudar).toHaveBeenCalledWith(undefined);
  });

  it("o botão mostra o cliente escolhido e a opção dele fica marcada", async () => {
    const usuario = userEvent.setup();
    seletor({ valor: 2 });
    expect(screen.getByRole("button", { name: /João Mendes/ })).toBeInTheDocument();

    await abrir(usuario);
    expect(screen.getByRole("option", { name: /João Mendes/ })).toHaveAttribute("aria-selected", "true");
  });

  it("teclado: setas movem a opção ativa e Enter escolhe", async () => {
    const usuario = userEvent.setup();
    const { aoMudar } = seletor();
    await abrir(usuario);
    const busca = screen.getByRole("combobox", { name: "Buscar em Cliente" });

    await usuario.keyboard("{ArrowDown}");
    expect(busca).toHaveAttribute("aria-activedescendant", screen.getByRole("option", { name: /Ana Ltda/ }).id);

    await usuario.keyboard("{Enter}");
    expect(aoMudar).toHaveBeenCalledWith(1);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("teclado: seta para cima no topo fica no primeiro item", async () => {
    const usuario = userEvent.setup();
    seletor();
    await abrir(usuario);

    await usuario.keyboard("{ArrowUp}");

    expect(screen.getByRole("combobox", { name: "Buscar em Cliente" })).toHaveAttribute(
      "aria-activedescendant",
      screen.getByRole("option", { name: "Todos os clientes" }).id,
    );
  });

  it("teclado: Enter sem nenhuma opção não escolhe nada", async () => {
    const usuario = userEvent.setup();
    const { aoMudar } = seletor();
    await abrir(usuario);
    await usuario.type(screen.getByRole("combobox", { name: "Buscar em Cliente" }), "zzz{Enter}");
    expect(aoMudar).not.toHaveBeenCalled();
  });

  it("teclado: Escape fecha a lista e devolve o foco ao botão", async () => {
    const usuario = userEvent.setup();
    seletor();
    await abrir(usuario);

    await usuario.keyboard("{Escape}");

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Cliente/ })).toHaveFocus();
  });

  it("clicar fora fecha a lista", async () => {
    const usuario = userEvent.setup();
    seletor();
    await abrir(usuario);

    await usuario.click(document.body);

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("o erro do campo aparece sob o seletor", () => {
    seletor({ erro: "Selecione um cliente." });
    expect(screen.getByText("Selecione um cliente.")).toBeInTheDocument();
  });
});
