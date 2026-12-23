"use client";

import { useCallback } from "react";
import { useCarregar } from "@/hooks/useCarregar";
import { api } from "@/lib/api";
import type { Cliente } from "@/lib/types";

// Busca um cliente pelo código, para mostrar o nome dele quando o filtro vem do endereço da página.
export function useCliente(codCliente?: number) {
  const buscar = useCallback(
    (signal: AbortSignal) => (codCliente ? api.obterCliente(codCliente, signal) : Promise.resolve<Cliente | null>(null)),
    [codCliente],
  );
  const { dados, erro } = useCarregar(buscar);
  return { cliente: dados?.codCliente === codCliente ? dados : null, erro: codCliente ? erro : null };
}
