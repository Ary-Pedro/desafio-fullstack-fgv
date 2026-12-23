"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

type Props = { isOpen: boolean; title: string; onClose: () => void; children: ReactNode };

export function Modal({ isOpen, title, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const tituloId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      aria-labelledby={tituloId}
      className="w-full max-w-lg rounded-lg bg-cartao p-0 text-texto backdrop:bg-black/40"
    >
      <div className="flex items-center justify-between border-b border-borda px-5 py-4">
        <h2 id={tituloId} className="text-lg font-semibold">{title}</h2>
        <button
          type="button"
          onClick={onClose}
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
