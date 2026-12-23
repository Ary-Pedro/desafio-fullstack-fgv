"use client";

import { useCallback } from "react";
import { useCarregar } from "@/hooks/useCarregar";
import { api } from "@/lib/api";

export function usePedido(codPedido: number) {
  const buscar = useCallback((signal: AbortSignal) => api.obterPedido(codPedido, signal), [codPedido]);
  const { dados, setDados, carregando, erro } = useCarregar(buscar);
  return { pedido: dados, setPedido: setDados, carregando, erro };
}
