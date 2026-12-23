"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";

// Barra fina na borda de baixo do aviso. Ao terminar, fecha o aviso.
// Pausa com o mouse sobre o aviso ou com a aba oculta.
export function BarraAviso({ duracao, id }: { duracao: number; id: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const barra = ref.current;
    const aviso = barra?.closest<HTMLElement>("[data-sonner-toast]");
    if (!barra || !aviso) return;

    const animacao = barra.animate(
      [{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }],
      { duration: duracao, easing: "linear", fill: "forwards" },
    );
    animacao.onfinish = () => toast.dismiss(id);

    let sobAviso = aviso.matches(":hover");
    const sincronizar = () => {
      if (sobAviso || document.hidden) animacao.pause();
      else animacao.play();
    };
    const entrar = () => {
      sobAviso = true;
      sincronizar();
    };
    const sair = () => {
      sobAviso = false;
      sincronizar();
    };

    aviso.addEventListener("pointerenter", entrar);
    aviso.addEventListener("pointerleave", sair);
    document.addEventListener("visibilitychange", sincronizar);
    sincronizar();

    return () => {
      aviso.removeEventListener("pointerenter", entrar);
      aviso.removeEventListener("pointerleave", sair);
      document.removeEventListener("visibilitychange", sincronizar);
      animacao.cancel();
    };
  }, [duracao, id]);

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[7px]"
    >
      <div
        ref={ref}
        className="absolute inset-x-0 bottom-0 h-[3px] origin-left bg-current opacity-40"
      />
    </div>
  );
}
