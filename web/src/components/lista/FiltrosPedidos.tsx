import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { SelecaoComBusca, type Opcao } from "@/components/ui/SelecaoComBusca";
import { useCliente } from "@/hooks/useCliente";
import { api } from "@/lib/api";
import { mascaraCnpj } from "@/lib/mascaras";
import type { Cliente, ConsultaPaginada, FiltroPedidos } from "@/lib/types";

const opcaoDoCliente = (c: Cliente): Opcao => ({ valor: c.codCliente, rotulo: c.nome, detalhe: mascaraCnpj(c.cnpj) });

async function buscarClientes(consulta: ConsultaPaginada, signal: AbortSignal) {
  const pagina = await api.listarClientes(consulta, signal);
  return { ...pagina, itens: pagina.itens.map(opcaoDoCliente) };
}

// Sem um máximo, o navegador aceita ano com cinco dígitos, que a API não reconhece.
const DATA_MAXIMA = "9999-12-31";

type Props = {
  filtro: FiltroPedidos;
  erroPeriodo?: string;
  aoMudar: (parcial: Partial<FiltroPedidos>) => void;
  aoLimpar: () => void;
};

export function FiltrosPedidos({ filtro, erroPeriodo, aoMudar, aoLimpar }: Props) {
  const { cliente, erro: erroCliente } = useCliente(filtro.codCliente);
  const temFiltro = !!(filtro.dataInicio || filtro.dataFim || filtro.codCliente);
  return (
    <div className="grid items-start gap-4 rounded-lg border border-borda bg-cartao p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.5fr)_auto]">
      <Input
        label="Data inicial"
        type="date"
        max={DATA_MAXIMA}
        value={filtro.dataInicio ?? ""}
        erro={erroPeriodo}
        onChange={(e) => aoMudar({ dataInicio: e.target.value || undefined })}
      />
      <Input
        label="Data final"
        type="date"
        max={DATA_MAXIMA}
        value={filtro.dataFim ?? ""}
        onChange={(e) => aoMudar({ dataFim: e.target.value || undefined })}
      />
      <SelecaoComBusca
        label="Cliente"
        rotuloTodos="Todos os clientes"
        nadaEncontrado="Nenhum cliente encontrado."
        dicaBusca="Buscar por nome ou CNPJ"
        buscar={buscarClientes}
        rotuloEscolhido={cliente?.nome}
        valor={filtro.codCliente}
        erro={erroCliente ?? undefined}
        aoMudar={(codCliente) => aoMudar({ codCliente })}
      />
      <Button variante="secondary" className="sm:mt-6 whitespace-nowrap" onClick={aoLimpar} disabled={!temFiltro}>
        Limpar filtros
      </Button>
    </div>
  );
}
