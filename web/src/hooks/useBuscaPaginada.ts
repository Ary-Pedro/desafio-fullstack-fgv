"use client";

import { useCallback, useEffect, useState } from "react";
import { mensagemDeErro } from "@/lib/api";
import type { ConsultaPaginada, Pagina } from "@/lib/types";

// Espera a digitação parar antes de consultar a API.
const ESPERA_MS = 250;

type Buscar<T> = (consulta: ConsultaPaginada, signal: AbortSignal) => Promise<Pagina<T>>;

// Mantém a página anterior na tela enquanto a nova chega. `buscar` precisa ser estável.
export function useBuscaPaginada<T>(buscar: Buscar<T>, { busca, page, pageSize }: ConsultaPaginada, ativo = true) {
  const [termo, setTermo] = useState(busca);
  const [versao, setVersao] = useState(0);
  const [resultado, setResultado] = useState<{ chave: string; pagina?: Pagina<T>; erro?: string } | null>(null);
  const chave = `${termo}|${page}|${pageSize}|${versao}`;

  useEffect(() => {
    if (busca === termo) return;
    const espera = setTimeout(() => setTermo(busca), ESPERA_MS);
    return () => clearTimeout(espera);
  }, [busca, termo]);

  useEffect(() => {
    if (!ativo) return;
    const controle = new AbortController();
    buscar({ busca: termo, page, pageSize }, controle.signal)
      .then((pagina) => setResultado({ chave, pagina }))
      .catch((falha) => {
        if (!controle.signal.aborted) setResultado((anterior) => ({ chave, pagina: anterior?.pagina, erro: mensagemDeErro(falha) }));
      });
    return () => controle.abort();
  }, [buscar, termo, page, pageSize, chave, ativo]);

  const recarregar = useCallback(() => setVersao((v) => v + 1), []);

  return {
    pagina: resultado?.pagina,
    erro: resultado?.chave === chave ? resultado.erro : undefined,
    carregando: ativo && (busca !== termo || resultado?.chave !== chave),
    recarregar,
  };
}
