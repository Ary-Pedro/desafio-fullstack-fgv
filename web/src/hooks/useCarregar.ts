"use client";

import { useCallback, useEffect, useState } from "react";
import { mensagemDeErro } from "@/lib/api";

// Carrega uma vez, descarta a resposta de quem saiu da tela e permite recarregar. `buscar` precisa ser estável.
export function useCarregar<T>(buscar: (signal: AbortSignal) => Promise<T>) {
  const [dados, setDados] = useState<T | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    const controle = new AbortController();
    buscar(controle.signal)
      .then((lido) => {
        setDados(lido);
        setErro(null);
      })
      .catch((falha) => {
        if (!controle.signal.aborted) setErro(mensagemDeErro(falha));
      })
      .finally(() => {
        if (!controle.signal.aborted) setCarregando(false);
      });
    return () => controle.abort();
  }, [buscar, versao]);

  const recarregar = useCallback(() => setVersao((v) => v + 1), []);

  return { dados, setDados, carregando, erro, recarregar };
}
