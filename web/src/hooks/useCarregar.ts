"use client";

import { useCallback, useEffect, useState } from "react";
import { mensagemDeErro } from "@/lib/api";

// Carrega os dados ao abrir a tela e permite recarregar. Se a pessoa sair antes, a requisição é cancelada.
// `buscar` deve ser definida fora do componente. Se for recriada a cada renderização, a consulta se repete sem parar.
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
