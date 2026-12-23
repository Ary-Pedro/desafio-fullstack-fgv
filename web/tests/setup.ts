import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import { toast } from "sonner";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  // O estado dos avisos do sonner é de módulo: sem limpar, um aviso vaza para o teste seguinte.
  toast.dismiss();
  vi.clearAllMocks();
});

// jsdom não implementa <dialog>.showModal/close: simula o estado "open" para o Modal funcionar.
HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
  this.removeAttribute("open");
};

// jsdom não implementa rolagem de elementos (usada pela lista do seletor).
Element.prototype.scrollIntoView = function scrollIntoView() {};

// jsdom não implementa a API Web Animations usada pela barra de tempo do aviso.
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
