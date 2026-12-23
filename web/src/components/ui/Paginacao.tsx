import { Button } from "@/components/ui/Button";

type Props = {
  pagina: { page: number; pageSize: number; total: number };
  singular: string;
  plural: string;
  rotulo?: string;
  aoMudar: (page: number) => void;
  // Sem isto o clique tiraria o foco de quem controla a lista (a busca da lista suspensa).
  manterFoco?: boolean;
  className?: string;
};

export function Paginacao({ pagina, singular, plural, rotulo = "Paginação", aoMudar, manterFoco = false, className = "" }: Props) {
  const totalPaginas = Math.max(1, Math.ceil(pagina.total / pagina.pageSize));
  const segurar = manterFoco ? (e: React.MouseEvent) => e.preventDefault() : undefined;
  return (
    <nav aria-label={rotulo} className={`flex flex-wrap items-center justify-between gap-3 text-sm text-texto-secundario ${className}`}>
      <span className="tabular-nums">
        Página {pagina.page} de {totalPaginas} · {pagina.total} {pagina.total === 1 ? singular : plural}
      </span>
      <div className="flex gap-2">
        <Button type="button" variante="secondary" disabled={pagina.page <= 1} onMouseDown={segurar} onClick={() => aoMudar(pagina.page - 1)}>
          Anterior
        </Button>
        <Button type="button" variante="secondary" disabled={pagina.page >= totalPaginas} onMouseDown={segurar} onClick={() => aoMudar(pagina.page + 1)}>
          Próxima
        </Button>
      </div>
    </nav>
  );
}
