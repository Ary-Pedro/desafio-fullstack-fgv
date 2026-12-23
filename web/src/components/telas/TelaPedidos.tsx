"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Estado } from "@/components/ui/Estado";
import { FiltrosPedidos } from "@/components/lista/FiltrosPedidos";
import { NovoPedidoModal } from "@/components/lista/NovoPedidoModal";
import { TabelaPedidos } from "@/components/lista/TabelaPedidos";
import { usePedidos } from "@/hooks/usePedidos";
import { enderecoDoFiltro } from "@/lib/filtros";
import type { FiltroPedidos } from "@/lib/types";

export function TelaPedidos({ filtroInicial = { page: 1 } }: { filtroInicial?: FiltroPedidos }) {
  const [filtro, setFiltro] = useState<FiltroPedidos>(filtroInicial);
  const [novoAberto, setNovoAberto] = useState(false);
  const periodoInvalido = !!filtro.dataInicio && !!filtro.dataFim && filtro.dataInicio > filtro.dataFim;
  const { pagina, carregando, erro } = usePedidos(filtro, periodoInvalido);

  const itens = pagina?.itens ?? [];

  // O filtro vai para o endereço: voltar de um pedido ou recarregar mantém a mesma consulta.
  function aplicar(novo: FiltroPedidos) {
    setFiltro(novo);
    window.history.replaceState(null, "", enderecoDoFiltro(novo));
  }

  const alterar = (parcial: Partial<FiltroPedidos>) => aplicar({ ...filtro, ...parcial, page: 1 });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Pedidos</h1>
        <Button onClick={() => setNovoAberto(true)}>Novo pedido</Button>
      </div>
      <FiltrosPedidos
        filtro={filtro}
        erroPeriodo={periodoInvalido ? "Data inicial maior que a data final." : undefined}
        aoMudar={alterar}
        aoLimpar={() => aplicar({ page: 1 })}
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
        <TabelaPedidos pagina={pagina} aoMudarPagina={(page) => aplicar({ ...filtro, page })} />
      )}
      <NovoPedidoModal aberto={novoAberto} aoFechar={() => setNovoAberto(false)} />
    </div>
  );
}
