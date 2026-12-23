"use client";

import { useState } from "react";
import { useBuscaPaginada } from "@/hooks/useBuscaPaginada";
import { api } from "@/lib/api";

const POR_PAGINA = 10;

// Catálogo com busca por nome: a digitação volta para a primeira página.
export function useProdutos(buscaInicial = "") {
  const [busca, setBusca] = useState(buscaInicial);
  const [page, setPage] = useState(1);
  const consulta = useBuscaPaginada(api.listarProdutos, { busca, page, pageSize: POR_PAGINA });

  return {
    ...consulta,
    produtos: consulta.pagina?.itens ?? [],
    busca,
    aoBuscar: (texto: string) => {
      setBusca(texto);
      setPage(1);
    },
    aoMudarPagina: setPage,
  };
}
