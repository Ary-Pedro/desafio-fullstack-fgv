"use client";

import { useCallback, useEffect, useState } from "react";
import { mensagemDeErro } from "@/lib/api";
import type { ConsultaPaginada, Pagina } from "@/lib/types";

// Tempo de espera depois da última tecla, para não consultar a API a cada letra.
const ESPERA_MS = 250;

type Buscar<T> = (consulta: ConsultaPaginada, signal: AbortSignal) => Promise<Pagina<T>>;

// Mostra a página anterior enquanto a nova carrega.
// `buscar` deve ser definida fora do componente. Se for recriada a cada renderização, a consulta se repete sem parar.
export function useBuscaPaginada<T>(buscar: Buscar<T>, { busca, page, pageSize }: ConsultaPaginada, ativo = true) {
  const [termo, setTermo] = useState(busca);
  const [versao, setVersao] = useState(0);
  const [resultado, setResultado] = useState<{ chave: string; pagina?: Pagina<T>; erro?: string } | null>(null);
  // Texto que identifica a consulta atual. Se o resultado guardado é de outra, a nova ainda está carregando.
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
    // Cancela a consulta anterior. Sem isso, uma resposta atrasada poderia substituir a mais nova.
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
