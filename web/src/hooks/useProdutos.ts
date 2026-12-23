"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Produto } from "@/lib/types";

export function useProdutos() {
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    const controle = new AbortController();
    api
      .listarProdutos(controle.signal)
      .then((lista) => {
        setProdutos(lista);
        setError(null);
      })
      .catch((erro) => {
        if (controle.signal.aborted) return;
        setError(erro instanceof Error ? erro.message : "Erro inesperado.");
      })
      .finally(() => {
        if (!controle.signal.aborted) setIsLoading(false);
      });
    return () => controle.abort();
  }, [versao]);

  const recarregar = useCallback(() => {
    setIsLoading(true);
    setVersao((v) => v + 1);
  }, []);

  return { produtos, isLoading, error, recarregar };
}
