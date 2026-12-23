import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { formatarData, formatarMoeda, mascaraCnpj } from "@/lib/masks";
import type { Pagina, PedidoResumo } from "@/lib/types";

type Props = { pagina: Pagina<PedidoResumo>; aoMudarPagina: (page: number) => void };

export function TabelaPedidos({ pagina, aoMudarPagina }: Props) {
  const router = useRouter();
  const totalPaginas = Math.max(1, Math.ceil(pagina.total / pagina.pageSize));
  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-x-auto rounded-lg border border-borda bg-cartao">
        <table className="w-full text-sm">
          <thead className="bg-fundo text-left text-texto-secundario">
            <tr>
              <th className="px-4 py-3 font-medium">Pedido</th>
              <th className="px-4 py-3 font-medium">Cliente</th>
              <th className="px-4 py-3 font-medium">CNPJ</th>
              <th className="px-4 py-3 font-medium">Data</th>
              <th className="px-4 py-3 text-right font-medium">Valor</th>
            </tr>
          </thead>
          <tbody>
            {pagina.itens.map((p) => (
              <tr
                key={p.codPedido}
                className="cursor-pointer border-t border-borda hover:bg-fundo"
                onClick={(e) => {
                  if (!(e.target as HTMLElement).closest("a")) router.push(`/pedidos/${p.codPedido}`);
                }}
              >
                <td className="relative px-4 py-3 font-medium">
                  <Link
                    href={`/pedidos/${p.codPedido}`}
                    className="text-link after:absolute after:inset-0 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link"
                  >
                    Pedido {p.codPedido}
                  </Link>
                </td>
                <td className="min-w-40 px-4 py-3">{p.nomeCliente}</td>
                <td className="whitespace-nowrap px-4 py-3 tabular-nums">{mascaraCnpj(p.cnpj)}</td>
                <td className="whitespace-nowrap px-4 py-3 tabular-nums">{formatarData(p.dataPedido)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{formatarMoeda(p.valorTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <nav aria-label="Paginação" className="flex flex-wrap items-center justify-between gap-3 text-sm text-texto-secundario">
        <span className="tabular-nums">
          Página {pagina.page} de {totalPaginas} · {pagina.total} {pagina.total === 1 ? "pedido" : "pedidos"}
        </span>
        <div className="flex gap-2">
          <Button variante="secondary" disabled={pagina.page <= 1} onClick={() => aoMudarPagina(pagina.page - 1)}>
            Anterior
          </Button>
          <Button variante="secondary" disabled={pagina.page >= totalPaginas} onClick={() => aoMudarPagina(pagina.page + 1)}>
            Próxima
          </Button>
        </div>
      </nav>
    </div>
  );
}
