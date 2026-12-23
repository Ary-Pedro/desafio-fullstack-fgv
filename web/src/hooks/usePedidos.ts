"use client";

import { useEffect, useState } from "react";
import { api, mensagemDeErro } from "@/lib/api";
import type { FiltroPedidos, Pagina, PedidoResumo } from "@/lib/types";

type Resultado = { chave: string; pagina?: Pagina<PedidoResumo>; erro?: string };

export function usePedidos(filtro: FiltroPedidos, pausado = false) {
  const { dataInicio, dataFim, codCliente, page } = filtro;
  // Texto que identifica a consulta atual. Se o resultado guardado é de outra, a nova ainda está carregando.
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
    // Cancela a consulta anterior. Sem isso, uma resposta atrasada poderia substituir a mais nova.
    return () => controle.abort();
  }, [dataInicio, dataFim, codCliente, page, chave, pausado]);

  // Mostra a página anterior enquanto a nova carrega, para a lista não sumir da tela.
  // Quando pausado, não busca nem mostra nada.
  const atual = resultado?.chave === chave ? resultado : null;
  return { pagina: pausado ? undefined : resultado?.pagina, carregando: !atual && !pausado, erro: atual?.erro };
}
