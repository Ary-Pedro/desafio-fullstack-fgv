import Link from "next/link";
import { Estado } from "@/components/ui/Estado";

type Props = {
  titulo: string;
  atalho?: { href: string; rotulo: string };
  carregando: boolean;
  erro: string | null;
};

// Topo das telas de um pedido: título, atalho para a outra tela e o estado de carregamento.
export function TopoPedido({ titulo, atalho, carregando, erro }: Props) {
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{titulo}</h1>
        {atalho && (
          <Link
            href={atalho.href}
            className="inline-flex h-10 items-center rounded-lg print:hidden border border-borda bg-cartao px-4 text-sm font-medium text-texto hover:bg-fundo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link"
          >
            {atalho.rotulo}
          </Link>
        )}
      </header>

      <Estado carregando={carregando} erro={erro} />

      {erro && (
        <Link href="/" className="self-start text-sm font-medium text-link hover:underline">
          Voltar para pedidos
        </Link>
      )}
    </>
  );
}
