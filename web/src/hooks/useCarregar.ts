"use client";

import { useCallback, useEffect, useState } from "react";
import { mensagemDeErro } from "@/lib/api";

type Buscar<T> = (signal: AbortSignal) => Promise<T>;
type Resultado<T> = { buscar: Buscar<T>; versao: number; dados: T | null; erro: string | null };

// Base de todas as consultas. Busca ao abrir a tela e sempre que `buscar` muda, e mantém os dados anteriores até a resposta chegar.
// `buscar` deve ser definida fora do componente ou com useCallback. Se for recriada a cada renderização, a consulta se repete sem parar.
export function useCarregar<T>(buscar: Buscar<T>, ativo = true) {
  const [versao, setVersao] = useState(0);
  const [resultado, setResultado] = useState<Resultado<T> | null>(null);

  useEffect(() => {
    if (!ativo) return;
    const controle = new AbortController();
    buscar(controle.signal)
      .then((dados) => setResultado({ buscar, versao, dados, erro: null }))
      .catch((falha) => {
        if (controle.signal.aborted) return;
        setResultado((anterior) => ({ buscar, versao, dados: anterior?.dados ?? null, erro: mensagemDeErro(falha) }));
      });
    // Cancela a consulta anterior. Sem isso, uma resposta atrasada poderia substituir a mais nova.
    return () => controle.abort();
  }, [buscar, versao, ativo]);

  const recarregar = useCallback(() => setVersao((v) => v + 1), []);
  const setDados = useCallback((dados: T) => setResultado((atual) => atual && { ...atual, dados }), []);

  // Se o resultado guardado é de outra consulta, a nova ainda está carregando.
  const atual = resultado?.buscar === buscar && resultado.versao === versao;
  return {
    dados: resultado?.dados ?? null,
    setDados,
    carregando: ativo && !atual,
    erro: atual ? resultado.erro : null,
    recarregar,
  };
}
