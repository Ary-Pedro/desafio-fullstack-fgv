import { createElement } from "react";
import { toast } from "sonner";
import { BarraAviso } from "@/components/ui/BarraAviso";

// Tempo que o aviso fica na tela. Quem conta é a BarraAviso, que fecha o aviso no fim.
const AVISO_DURACAO_MS = 4000;

// Todos os avisos usam o mesmo id. Assim, um aviso novo substitui o anterior.
const AVISO_ID = "aviso";

// Muda a cada aviso, para a barra de tempo recomeçar do zero.
let ciclo = 0;

function aviso(mensagem: string, tipo: "success" | "error") {
  ciclo += 1;
  const opcoes = {
    id: AVISO_ID,
    // Desliga a contagem do sonner, que não continua depois que o mouse sai do aviso. A BarraAviso conta no lugar dela.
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
