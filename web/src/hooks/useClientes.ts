"use client";

import { useCarregar } from "@/hooks/useCarregar";
import { api } from "@/lib/api";
import type { Cliente } from "@/lib/types";

const nenhum: Cliente[] = [];

export function useClientes() {
  const { dados, carregando, erro } = useCarregar(api.listarClientes);
  return { clientes: dados ?? nenhum, carregando, erro };
}
