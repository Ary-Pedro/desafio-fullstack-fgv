import { Button } from "@/components/ui/Button";

type Props = {
  pagina: { page: number; pageSize: number; total: number };
  singular: string;
  plural: string;
  rotulo?: string;
  aoMudar: (page: number) => void;
  // Usado na lista suspensa: trocar de página não tira o foco do campo de busca.
  manterFoco?: boolean;
  className?: string;
};

export function Paginacao({ pagina, singular, plural, rotulo = "Paginação", aoMudar, manterFoco = false, className = "" }: Props) {
  const totalPaginas = Math.max(1, Math.ceil(pagina.total / pagina.pageSize));
  const segurar = manterFoco ? (e: React.MouseEvent) => e.preventDefault() : undefined;
  // Usa aria-disabled em vez de disabled, para o botão não perder o foco do teclado ao chegar na última página.
  const botao = (rotuloBotao: string, destino: number) => {
    const parado = destino < 1 || destino > totalPaginas;
    return (
      <Button
        type="button"
        variante="secondary"
        aria-disabled={parado || undefined}
        className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
        onMouseDown={segurar}
        onClick={() => !parado && aoMudar(destino)}
      >
        {rotuloBotao}
      </Button>
    );
  };
  return (
    <nav aria-label={rotulo} className={`flex flex-wrap items-center justify-between gap-3 text-sm text-texto-secundario ${className}`}>
      <span className="tabular-nums">
        Página {pagina.page} de {totalPaginas} · {pagina.total} {pagina.total === 1 ? singular : plural}
      </span>
      <div className="flex gap-2">
        {botao("Anterior", pagina.page - 1)}
        {botao("Próxima", pagina.page + 1)}
      </div>
    </nav>
  );
}
