import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MenuPrincipal } from "@/components/ui/MenuPrincipal";
import { useToast } from "@/hooks/useToast";
import { renderizar } from "../apoio";

const { caminho } = vi.hoisted(() => ({ caminho: { valor: "/" } }));
vi.mock("next/navigation", () => ({ usePathname: () => caminho.valor, useRouter: () => ({ push: vi.fn() }) }));

function Disparador() {
  const { avisarSucesso, avisarErro } = useToast();
  return (
    <>
      <button onClick={() => avisarSucesso("Item incluído.")}>sucesso</button>
      <button onClick={() => avisarErro("Estoque insuficiente.")}>erro</button>
    </>
  );
}

describe("avisos (useToast)", () => {
  it("aviso de sucesso e de erro aparecem na tela", async () => {
    const usuario = userEvent.setup();
    renderizar(<Disparador />);

    await usuario.click(screen.getByRole("button", { name: "sucesso" }));
    expect(await screen.findByText("Item incluído.")).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "erro" }));
    expect(await screen.findByText("Estoque insuficiente.")).toBeInTheDocument();
  });

  it("um aviso novo substitui o anterior", async () => {
    const usuario = userEvent.setup();
    renderizar(<Disparador />);

    await usuario.click(screen.getByRole("button", { name: "sucesso" }));
    await screen.findByText("Item incluído.");
    await usuario.click(screen.getByRole("button", { name: "erro" }));

    expect(await screen.findByText("Estoque insuficiente.")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("Item incluído.")).not.toBeInTheDocument());
  });

  it("a barra de tempo fecha o aviso quando termina", async () => {
    const usuario = userEvent.setup();
    const animacoes: { onfinish: null | (() => void) }[] = [];
    const animarOriginal = Element.prototype.animate;
    Element.prototype.animate = vi.fn(() => {
      const animacao = { pause: vi.fn(), play: vi.fn(), cancel: vi.fn(), onfinish: null as null | (() => void) };
      animacoes.push(animacao);
      return animacao as unknown as Animation;
    });
    try {
      renderizar(<Disparador />);
      await usuario.click(screen.getByRole("button", { name: "sucesso" }));
      await screen.findByText("Item incluído.");

      animacoes.at(-1)?.onfinish?.();

      await waitFor(() => expect(screen.queryByText("Item incluído.")).not.toBeInTheDocument());
    } finally {
      Element.prototype.animate = animarOriginal;
    }
  });

  it("pausa a barra com o mouse sobre o aviso e retoma ao sair", async () => {
    const usuario = userEvent.setup();
    const animacoes: { pause: ReturnType<typeof vi.fn>; play: ReturnType<typeof vi.fn> }[] = [];
    const animarOriginal = Element.prototype.animate;
    Element.prototype.animate = vi.fn(() => {
      const animacao = { pause: vi.fn(), play: vi.fn(), cancel: vi.fn(), onfinish: null };
      animacoes.push(animacao);
      return animacao as unknown as Animation;
    });
    try {
      renderizar(<Disparador />);
      await usuario.click(screen.getByRole("button", { name: "sucesso" }));
      const aviso = (await screen.findByText("Item incluído.")).closest("[data-sonner-toast]") as HTMLElement;
      expect(animacoes.at(-1)?.play).toHaveBeenCalled();

      fireEvent(aviso, new Event("pointerenter"));
      expect(animacoes.at(-1)?.pause).toHaveBeenCalled();

      fireEvent(aviso, new Event("pointerleave"));
      expect(animacoes.at(-1)?.play).toHaveBeenCalledTimes(2);
    } finally {
      Element.prototype.animate = animarOriginal;
    }
  });
});

describe("avisos pelo teclado", () => {
  it("pausa a barra enquanto o foco está no aviso e retoma quando ele sai", async () => {
    const usuario = userEvent.setup();
    const animacoes: { pause: ReturnType<typeof vi.fn>; play: ReturnType<typeof vi.fn> }[] = [];
    const animarOriginal = Element.prototype.animate;
    Element.prototype.animate = vi.fn(() => {
      const animacao = { pause: vi.fn(), play: vi.fn(), cancel: vi.fn(), onfinish: null };
      animacoes.push(animacao);
      return animacao as unknown as Animation;
    });
    try {
      renderizar(<Disparador />);
      await usuario.click(screen.getByRole("button", { name: "sucesso" }));
      const aviso = (await screen.findByText("Item incluído.")).closest("[data-sonner-toast]") as HTMLElement;
      const fechar = aviso.querySelector("button") as HTMLButtonElement;
      const tocou = () => animacoes.at(-1)!.play.mock.calls.length;
      const antes = tocou();

      fireEvent.focusIn(fechar);
      expect(animacoes.at(-1)?.pause).toHaveBeenCalled();
      // Foco que só muda de lugar dentro do aviso não retoma a contagem.
      fireEvent.focusOut(fechar, { relatedTarget: aviso });
      expect(tocou()).toBe(antes);

      fireEvent.focusOut(fechar, { relatedTarget: null });
      expect(tocou()).toBe(antes + 1);
    } finally {
      Element.prototype.animate = animarOriginal;
    }
  });
});

describe("MenuPrincipal", () => {
  it("mostra os três itens com seus links", () => {
    caminho.valor = "/";
    renderizar(<MenuPrincipal />);
    expect(screen.getByRole("link", { name: "Pedidos" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Produtos" })).toHaveAttribute("href", "/produtos/novo");
    expect(screen.getByRole("link", { name: "Clientes" })).toHaveAttribute("href", "/clientes/novo");
  });

  it("marca Pedidos também nas telas de pedido", () => {
    caminho.valor = "/pedidos/7/editar";
    renderizar(<MenuPrincipal />);
    expect(screen.getByRole("link", { name: "Pedidos" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Clientes" })).not.toHaveAttribute("aria-current");
  });

  it("marca Produtos na tela de produto", () => {
    caminho.valor = "/produtos/novo";
    renderizar(<MenuPrincipal />);
    expect(screen.getByRole("link", { name: "Produtos" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Pedidos" })).not.toHaveAttribute("aria-current");
  });
});
