type Props = { carregando?: boolean; erro?: string | null; vazio?: boolean; mensagemVazia?: string };

// Renderiza só carregando, erro ou vazio; com dados, não renderiza nada.
export function Estado({ carregando = false, erro, vazio = false, mensagemVazia }: Props) {
  if (carregando) return <p role="status" className="py-8 text-center text-sm text-texto-secundario">Carregando…</p>;
  if (erro) return <p role="alert" className="py-8 text-center text-sm text-perigo">{erro}</p>;
  if (vazio) return <p className="py-8 text-center text-sm text-texto-secundario">{mensagemVazia}</p>;
  return null;
}
