"use client";

import { useCallback } from "react";
import { useCarregar } from "@/hooks/useCarregar";
import { api } from "@/lib/api";
import type { FiltroPedidos } from "@/lib/types";

export function usePedidos({ dataInicio, dataFim, codCliente, page }: FiltroPedidos, pausado = false) {
  const buscar = useCallback(
    (signal: AbortSignal) => api.listarPedidos({ dataInicio, dataFim, codCliente, page }, signal),
    [dataInicio, dataFim, codCliente, page],
  );
  const { dados, carregando, erro } = useCarregar(buscar, !pausado);
  // Com o filtro inválido ou com erro, não mostra a página anterior, porque ela é de outro filtro.
  return { pagina: pausado || erro ? null : dados, carregando, erro };
}
