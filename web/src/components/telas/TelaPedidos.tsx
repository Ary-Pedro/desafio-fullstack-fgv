"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Estado } from "@/components/ui/Estado";
import { FiltrosPedidos } from "@/components/lista/FiltrosPedidos";
import { NovoPedidoModal } from "@/components/lista/NovoPedidoModal";
import { TabelaPedidos } from "@/components/lista/TabelaPedidos";
import { useClientes } from "@/hooks/useClientes";
import { usePedidos } from "@/hooks/usePedidos";
import type { FiltroPedidos } from "@/lib/types";

export function TelaPedidos() {
  const [filtro, setFiltro] = useState<FiltroPedidos>({ page: 1 });
  const [novoAberto, setNovoAberto] = useState(false);
  const periodoInvalido = !!filtro.dataInicio && !!filtro.dataFim && filtro.dataInicio > filtro.dataFim;
  const { pagina, carregando, erro } = usePedidos(filtro, periodoInvalido);
  const { clientes, erro: erroClientes } = useClientes();

  const itens = pagina?.itens ?? [];

  function alterar(parcial: Partial<FiltroPedidos>) {
    setFiltro((f) => ({ ...f, ...parcial, page: 1 }));
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Pedidos</h1>
        <Button onClick={() => setNovoAberto(true)}>Novo pedido</Button>
      </div>
      <FiltrosPedidos
        filtro={filtro}
        clientes={clientes}
        erroClientes={erro ? undefined : erroClientes}
        erroPeriodo={periodoInvalido ? "Data inicial maior que a data final." : undefined}
        aoMudar={alterar}
        aoLimpar={() => setFiltro({ page: 1 })}
      />
      <Estado
        carregando={carregando}
        erro={erro}
        vazio={!carregando && !erro && !periodoInvalido && itens.length === 0}
        mensagemVazia="Nenhum pedido neste filtro. Use Novo pedido para abrir o primeiro."
      />
      {!carregando && !erro && !periodoInvalido && itens.length === 0 && (
        <div className="flex justify-center">
          <Button variante="secondary" onClick={() => setNovoAberto(true)}>Novo pedido</Button>
        </div>
      )}
      {!carregando && !erro && pagina && itens.length > 0 && (
        <TabelaPedidos pagina={pagina} aoMudarPagina={(page) => setFiltro((f) => ({ ...f, page }))} />
      )}
      <NovoPedidoModal aberto={novoAberto} aoFechar={() => setNovoAberto(false)} />
    </div>
  );
}
