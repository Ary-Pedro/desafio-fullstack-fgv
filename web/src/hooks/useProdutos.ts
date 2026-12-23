"use client";

import { useCarregar } from "@/hooks/useCarregar";
import { api } from "@/lib/api";
import type { Produto } from "@/lib/types";

const nenhum: Produto[] = [];

export function useProdutos() {
  const { dados, carregando, erro, recarregar } = useCarregar(api.listarProdutos);
  return { produtos: dados ?? nenhum, carregando, erro, recarregar };
}
