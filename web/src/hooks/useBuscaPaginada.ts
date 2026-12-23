"use client";

import { useCallback, useEffect, useState } from "react";
import { useCarregar } from "@/hooks/useCarregar";
import type { ConsultaPaginada, Pagina } from "@/lib/types";

// Tempo de espera depois da última tecla, para não consultar a API a cada letra.
const ESPERA_MS = 250;

type Buscar<T> = (consulta: ConsultaPaginada, signal: AbortSignal) => Promise<Pagina<T>>;

// `buscar` deve ser definida fora do componente, pelo mesmo motivo de useCarregar.
export function useBuscaPaginada<T>(buscar: Buscar<T>, { busca, page, pageSize }: ConsultaPaginada, ativo = true) {
  const [termo, setTermo] = useState(busca);

  useEffect(() => {
    if (busca === termo) return;
    const espera = setTimeout(() => setTermo(busca), ESPERA_MS);
    return () => clearTimeout(espera);
  }, [busca, termo]);

  const buscarPagina = useCallback(
    (signal: AbortSignal) => buscar({ busca: termo, page, pageSize }, signal),
    [buscar, termo, page, pageSize],
  );
  const { dados, carregando, erro, recarregar } = useCarregar(buscarPagina, ativo);

  return { pagina: dados, erro, carregando: ativo && (busca !== termo || carregando), recarregar };
}
