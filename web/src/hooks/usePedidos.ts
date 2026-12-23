"use client";

import { useEffect, useState } from "react";
import { api, mensagemDeErro } from "@/lib/api";
import type { FiltroPedidos, Pagina, PedidoResumo } from "@/lib/types";

type Resultado = { chave: string; pagina?: Pagina<PedidoResumo>; erro?: string };

export function usePedidos(filtro: FiltroPedidos, pausado = false) {
  const { dataInicio, dataFim, codCliente, page } = filtro;
  const chave = `${dataInicio}|${dataFim}|${codCliente}|${page}`;
  const [resultado, setResultado] = useState<Resultado | null>(null);

  useEffect(() => {
    if (pausado) return;
    const controle = new AbortController();
    api
      .listarPedidos({ dataInicio, dataFim, codCliente, page }, controle.signal)
      .then((pagina) => setResultado({ chave, pagina }))
      .catch((falha) => {
        if (controle.signal.aborted) return;
        setResultado({ chave, erro: mensagemDeErro(falha) });
      });
    return () => controle.abort();
  }, [dataInicio, dataFim, codCliente, page, chave, pausado]);

  // Resultado de outra busca (filtro antigo) conta como carregando; pausado não busca.
  const atual = resultado?.chave === chave ? resultado : null;
  return { pagina: atual?.pagina, carregando: !atual && !pausado, erro: atual?.erro };
}
