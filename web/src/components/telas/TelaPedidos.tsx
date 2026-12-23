"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Estado } from "@/components/ui/Estado";
import { FiltrosPedidos } from "@/components/lista/FiltrosPedidos";
import { NovoPedidoModal } from "@/components/lista/NovoPedidoModal";
import { TabelaPedidos } from "@/components/lista/TabelaPedidos";
import { usePedidos } from "@/hooks/usePedidos";
import { enderecoDoFiltro, filtroDoEndereco } from "@/lib/filtros";
import type { FiltroPedidos } from "@/lib/types";

export function TelaPedidos() {
  const parametros = useSearchParams();
  const [filtro, setFiltro] = useState(() => filtroDoEndereco(parametros));
  const [novoAberto, setNovoAberto] = useState(false);
  const [enderecoVisto, setEnderecoVisto] = useState(parametros.toString());
  // O endereço também muda fora dos filtros: no menu, na logo e no botão voltar do navegador. A tela acompanha.
  if (parametros.toString() !== enderecoVisto) {
    setEnderecoVisto(parametros.toString());
    setFiltro(filtroDoEndereco(parametros));
  }
  // Se a data inicial é depois da final, a busca nem é feita. O aviso aparece no campo até a pessoa corrigir.
  const periodoInvalido = !!filtro.dataInicio && !!filtro.dataFim && filtro.dataInicio > filtro.dataFim;
  const { pagina, carregando, erro } = usePedidos(filtro, periodoInvalido);

  const itens = pagina?.itens ?? [];
  const vazio = !carregando && !erro && !periodoInvalido && itens.length === 0;
  // Existem pedidos, mas não nesta página. Acontece quando o endereço pede uma página que não existe.
  const alemDoFim = vazio && !!pagina?.total;

  // Guarda o filtro no endereço da página, para ele continuar lá ao voltar de um pedido ou recarregar.
  function aplicar(novo: FiltroPedidos) {
    setFiltro(novo);
    window.history.replaceState(null, "", enderecoDoFiltro(novo));
  }

  // Ao mudar o filtro, volta para a primeira página.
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
        carregando={carregando && itens.length === 0}
        erro={erro}
        vazio={vazio}
        mensagemVazia={alemDoFim ? "Esta página não existe mais." : "Nenhum pedido neste filtro. Use Novo pedido para abrir o primeiro."}
      />
      {vazio && (
        <div className="flex justify-center">
          {alemDoFim ? (
            <Button variante="secondary" onClick={() => aplicar({ ...filtro, page: 1 })}>Ir para a primeira página</Button>
          ) : (
            <Button variante="secondary" onClick={() => setNovoAberto(true)}>Novo pedido</Button>
          )}
        </div>
      )}
      {pagina && itens.length > 0 && (
        <div aria-busy={carregando || undefined} className="transition-opacity aria-busy:opacity-60 motion-reduce:transition-none">
          <TabelaPedidos pagina={pagina} aoMudarPagina={(page) => aplicar({ ...filtro, page })} />
        </div>
      )}
      <NovoPedidoModal aberto={novoAberto} aoFechar={() => setNovoAberto(false)} />
    </div>
  );
}
