"use client";

import { useCallback } from "react";
import { useCarregar } from "@/hooks/useCarregar";
import { api } from "@/lib/api";
import type { Cliente } from "@/lib/types";

// Um cliente pelo código, para dar nome ao filtro que veio do endereço da página.
export function useCliente(codCliente?: number) {
  const buscar = useCallback(
    (signal: AbortSignal) => (codCliente ? api.obterCliente(codCliente, signal) : Promise.resolve<Cliente | null>(null)),
    [codCliente],
  );
  const { dados, erro } = useCarregar(buscar);
  return { cliente: dados?.codCliente === codCliente ? dados : null, erro: codCliente ? erro : null };
}
