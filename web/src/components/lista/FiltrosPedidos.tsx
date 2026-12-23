import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { SelecaoComBusca } from "@/components/ui/SelecaoComBusca";
import { mascaraCnpj } from "@/lib/masks";
import type { Cliente, FiltroPedidos } from "@/lib/types";

type Props = {
  filtro: FiltroPedidos;
  clientes: Cliente[];
  erroClientes?: string | null;
  erroPeriodo?: string;
  aoMudar: (parcial: Partial<FiltroPedidos>) => void;
  aoLimpar: () => void;
};

export function FiltrosPedidos({ filtro, clientes, erroClientes, erroPeriodo, aoMudar, aoLimpar }: Props) {
  const temFiltro = !!(filtro.dataInicio || filtro.dataFim || filtro.codCliente);
  return (
    <div className="grid items-start gap-4 rounded-lg border border-borda bg-cartao p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.5fr)_auto]">
      <Input
        label="Data inicial"
        type="date"
        value={filtro.dataInicio ?? ""}
        erro={erroPeriodo}
        onChange={(e) => aoMudar({ dataInicio: e.target.value || undefined })}
      />
      <Input
        label="Data final"
        type="date"
        value={filtro.dataFim ?? ""}
        onChange={(e) => aoMudar({ dataFim: e.target.value || undefined })}
      />
      <SelecaoComBusca
        label="Cliente"
        rotuloTodos="Todos os clientes"
        opcoes={clientes.map((c) => ({ valor: c.codCliente, rotulo: c.nome, detalhe: mascaraCnpj(c.cnpj) }))}
        valor={filtro.codCliente}
        erro={erroClientes ?? undefined}
        aoMudar={(codCliente) => aoMudar({ codCliente })}
      />
      <Button variante="secondary" className="sm:mt-6 whitespace-nowrap" onClick={aoLimpar} disabled={!temFiltro}>
        Limpar filtros
      </Button>
    </div>
  );
}
