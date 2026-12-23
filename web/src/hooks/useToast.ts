import { createElement } from "react";
import { toast } from "sonner";
import { BarraAviso } from "@/components/ui/BarraAviso";

// Única fonte do tempo de vida do aviso: a barra usa este valor e fecha ao fim dela.
const AVISO_DURACAO_MS = 4000;

// Id fixo: um aviso novo substitui o anterior e reinicia o tempo de exibição.
const AVISO_ID = "aviso";

// Muda a cada aviso: a barra remonta e recomeça do zero.
let ciclo = 0;

function aviso(mensagem: string, tipo: "success" | "error") {
  ciclo += 1;
  const opcoes = {
    id: AVISO_ID,
    // Sem timer do sonner (que não reinicia após hover); o fim da barra fecha o aviso.
    duration: Infinity,
    description: createElement(BarraAviso, {
      key: ciclo,
      duracao: AVISO_DURACAO_MS,
      id: AVISO_ID,
    }),
  };
  return tipo === "success"
    ? toast.success(mensagem, opcoes)
    : toast.error(mensagem, opcoes);
}

export function useToast() {
  return {
    avisarSucesso: (mensagem: string) => aviso(mensagem, "success"),
    avisarErro: (mensagem: string) => aviso(mensagem, "error"),
  };
}
