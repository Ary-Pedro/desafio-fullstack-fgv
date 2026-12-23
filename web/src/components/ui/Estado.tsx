type Props = { isLoading?: boolean; error?: string | null; isEmpty?: boolean; emptyMessage?: string };

// Renderiza só carregando, erro ou vazio; com dados, não renderiza nada.
export function Estado({ isLoading = false, error, isEmpty = false, emptyMessage }: Props) {
  if (isLoading) return <p role="status" className="py-8 text-center text-sm text-texto-secundario">Carregando…</p>;
  if (error) return <p role="alert" className="py-8 text-center text-sm text-perigo">{error}</p>;
  if (isEmpty) return <p className="py-8 text-center text-sm text-texto-secundario">{emptyMessage}</p>;
  return null;
}
