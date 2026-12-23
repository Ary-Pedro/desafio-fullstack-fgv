"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

type Props = { aberto: boolean; titulo: string; aoFechar: () => void; children: ReactNode };

// Usa o <dialog> do navegador, que já prende o foco do teclado na janela e o devolve ao fechar.
export function Modal({ aberto, titulo, aoFechar, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const tituloId = useId();
  // Guarda se o clique começou fora da janela.
  // Selecionar um texto e soltar o mouse do lado de fora não deve fechá-la.
  const pressionouFora = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (aberto && !dialog.open) dialog.showModal();
    if (!aberto && dialog.open) dialog.close();
  }, [aberto]);

  return (
    <dialog
      ref={ref}
      // A tecla Esc também chama aoFechar, para a janela não fechar durante um envio.
      onCancel={(e) => { e.preventDefault(); aoFechar(); }}
      aria-labelledby={tituloId}
      onMouseDown={(e) => { pressionouFora.current = e.target === e.currentTarget; }}
      onClick={(e) => { if (pressionouFora.current && e.target === e.currentTarget) aoFechar(); }}
      className="m-auto w-full max-w-lg rounded-lg bg-cartao p-0 text-texto backdrop:bg-black/40"
    >
      <div className="flex items-center justify-between border-b border-borda px-5 py-4">
        <h2 id={tituloId} className="text-lg font-semibold">{titulo}</h2>
        <button
          type="button"
          onClick={aoFechar}
          aria-label="Fechar"
          className="flex size-8 items-center justify-center rounded-lg text-texto-secundario hover:bg-fundo focus-visible:outline-2 focus-visible:outline-link"
        >
          ×
        </button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}
