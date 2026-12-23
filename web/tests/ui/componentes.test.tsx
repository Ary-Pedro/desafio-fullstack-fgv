import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Estado } from "@/components/ui/Estado";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { renderizar } from "../apoio";

describe("Modal", () => {
  it("mostra o título, fecha pelo botão Fechar e avisa o pai", async () => {
    const usuario = userEvent.setup();
    const aoFechar = vi.fn();
    renderizar(
      <Modal aberto titulo="Novo pedido" aoFechar={aoFechar}>
        <p>conteúdo</p>
      </Modal>,
    );

    expect(screen.getByRole("dialog", { name: "Novo pedido" })).toHaveAttribute("open");
    await usuario.click(screen.getByRole("button", { name: "Fechar" }));
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  it("evento cancel (tecla Escape) chama aoFechar e cancela o fechamento padrão", () => {
    const aoFechar = vi.fn();
    renderizar(
      <Modal aberto titulo="Novo pedido" aoFechar={aoFechar}>
        <p>conteúdo</p>
      </Modal>,
    );
    const naoCancelado = fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
    expect(aoFechar).toHaveBeenCalledTimes(1);
    expect(naoCancelado).toBe(false);
  });

  it("abre e fecha conforme a prop aberto", () => {
    const { rerender } = renderizar(
      <Modal aberto={false} titulo="Novo pedido" aoFechar={vi.fn()}>
        <p>conteúdo</p>
      </Modal>,
    );
    expect(screen.getByRole("dialog", { hidden: true })).not.toHaveAttribute("open");

    rerender(
      <Modal aberto titulo="Novo pedido" aoFechar={vi.fn()}>
        <p>conteúdo</p>
      </Modal>,
    );
    expect(screen.getByRole("dialog")).toHaveAttribute("open");
  });
});

describe("Modal: clique no fundo", () => {
  const montar = () => {
    const aoFechar = vi.fn();
    renderizar(
      <Modal aberto titulo="Novo pedido" aoFechar={aoFechar}>
        <p>conteúdo</p>
      </Modal>,
    );
    return { aoFechar, dialogo: screen.getByRole("dialog") };
  };

  it("fecha quando o clique começa e termina fora do conteúdo", () => {
    const { aoFechar, dialogo } = montar();
    fireEvent.mouseDown(dialogo);
    fireEvent.click(dialogo);
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  it("não fecha com clique no conteúdo nem ao arrastar de dentro para fora", () => {
    const { aoFechar, dialogo } = montar();
    fireEvent.mouseDown(screen.getByText("conteúdo"));
    fireEvent.click(screen.getByText("conteúdo"));
    fireEvent.mouseDown(screen.getByText("conteúdo"));
    fireEvent.click(dialogo);
    expect(aoFechar).not.toHaveBeenCalled();
  });
});

describe("Input: dica", () => {
  it("liga a dica ao campo para o leitor de tela", () => {
    renderizar(<Input label="Quantidade" dica="Máx. 5" />);
    expect(screen.getByLabelText("Quantidade")).toHaveAccessibleDescription("Máx. 5");
  });

  it("sem erro nem dica, o campo não aponta para descrição alguma", () => {
    renderizar(<Input label="Nome" dica="" />);
    expect(screen.getByLabelText("Nome")).not.toHaveAttribute("aria-describedby");
  });
});

describe("ConfirmDialog", () => {
  it("enquanto carrega, Escape não fecha e Cancelar não responde", async () => {
    const usuario = userEvent.setup();
    const aoCancelar = vi.fn();
    renderizar(
      <ConfirmDialog
        aberto
        titulo="Confirmar remoção"
        mensagem="Remover?"
        rotuloConfirmar="Remover item"
        carregando
        aoConfirmar={vi.fn()}
        aoCancelar={aoCancelar}
      />,
    );

    fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
    await usuario.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(aoCancelar).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Remover item" })).toHaveAttribute("aria-busy", "true");
  });

  it("sem carregar, Confirmar e Cancelar chamam o callback certo", async () => {
    const usuario = userEvent.setup();
    const aoConfirmar = vi.fn();
    const aoCancelar = vi.fn();
    renderizar(
      <ConfirmDialog
        aberto
        titulo="Confirmar remoção"
        mensagem="Remover?"
        rotuloConfirmar="Remover item"
        aoConfirmar={aoConfirmar}
        aoCancelar={aoCancelar}
      />,
    );

    await usuario.click(screen.getByRole("button", { name: "Remover item" }));
    await usuario.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(aoConfirmar).toHaveBeenCalledTimes(1);
    expect(aoCancelar).toHaveBeenCalledTimes(1);
  });
});

describe("Estado", () => {
  it("carregando mostra o aviso de carregamento como status", () => {
    renderizar(<Estado carregando />);
    expect(screen.getByRole("status")).toHaveTextContent("Carregando…");
  });

  it("erro mostra a mensagem como alerta", () => {
    renderizar(<Estado erro="Falha." />);
    expect(screen.getByRole("alert")).toHaveTextContent("Falha.");
  });

  it("vazio mostra a mensagem da lista vazia", () => {
    renderizar(<Estado vazio mensagemVazia="Nada aqui." />);
    expect(screen.getByText("Nada aqui.")).toBeInTheDocument();
  });

  it("sem nenhum estado não renderiza texto", () => {
    const { container } = renderizar(<Estado />);
    expect(container.querySelector("p")).toBeNull();
  });
});

describe("Button", () => {
  it("carregando marca aria-busy e não envia o clique", async () => {
    const usuario = userEvent.setup();
    const aoClicar = vi.fn();
    renderizar(
      <Button carregando onClick={aoClicar}>
        Salvar
      </Button>,
    );
    const botao = screen.getByRole("button", { name: "Salvar" });

    await usuario.click(botao);

    expect(botao).toHaveAttribute("aria-busy", "true");
    expect(aoClicar).not.toHaveBeenCalled();
  });

  it("clique normal chama o onClick", async () => {
    const usuario = userEvent.setup();
    const aoClicar = vi.fn();
    renderizar(<Button onClick={aoClicar}>Salvar</Button>);
    await usuario.click(screen.getByRole("button", { name: "Salvar" }));
    expect(aoClicar).toHaveBeenCalledTimes(1);
  });
});

describe("Input", () => {
  it("o rótulo fica associado ao campo", () => {
    renderizar(<Input label="Nome" />);
    expect(screen.getByLabelText("Nome")).toBeInTheDocument();
  });

  it("erro marca o campo como inválido e liga a mensagem por aria-describedby", () => {
    renderizar(<Input label="Nome" erro="Informe o nome." />);
    const campo = screen.getByLabelText("Nome");
    expect(campo).toHaveAttribute("aria-invalid", "true");
    expect(document.getElementById(campo.getAttribute("aria-describedby") ?? "")).toHaveTextContent("Informe o nome.");
  });

  it("dica aparece quando não há erro, e o erro a substitui", () => {
    const { rerender } = renderizar(<Input label="Quantidade" dica="1 a 5" />);
    expect(screen.getByText("1 a 5")).toBeInTheDocument();

    rerender(<Input label="Quantidade" dica="1 a 5" erro="Quantidade inválida." />);
    expect(screen.getByText("Quantidade inválida.")).toBeInTheDocument();
    expect(screen.queryByText("1 a 5")).not.toBeInTheDocument();
  });
});
