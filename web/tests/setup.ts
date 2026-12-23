import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import { toast } from "sonner";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  // Sem limpar, o filtro no endereço e o aviso de um teste apareceriam no teste seguinte.
  window.history.replaceState(null, "", "/");
  toast.dismiss();
  vi.clearAllMocks();
});

// O jsdom não tem showModal nem close. Esta versão simples abre e fecha o <dialog>, para o Modal funcionar.
HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
  this.removeAttribute("open");
};

// O jsdom não tem scrollIntoView, usado pela lista suspensa.
Element.prototype.scrollIntoView = function scrollIntoView() {};

// O jsdom não tem animate, usado pela barra de tempo do aviso.
if (!Element.prototype.animate) {
  Element.prototype.animate = function animate() {
    const animacao = {
      onfinish: null as null | (() => void),
      play() {},
      pause() {},
      cancel() {},
    };
    return animacao as unknown as Animation;
  };
}
