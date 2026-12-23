"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const itens = [
  {
    href: "/",
    rotulo: "Pedidos",
    ativo: (caminho: string) => caminho === "/" || caminho.startsWith("/pedidos"),
    icone: "M9 4h6v3H9zM9 5H5v16h14V5h-4M8 12h8M8 16h5",
  },
  {
    href: "/produtos/novo",
    rotulo: "Produtos",
    ativo: (caminho: string) => caminho.startsWith("/produtos"),
    icone: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9",
  },
  {
    href: "/clientes/novo",
    rotulo: "Clientes",
    ativo: (caminho: string) => caminho.startsWith("/clientes"),
    icone: "M4 21V5l8-2v18M12 9h8v12H4M7 8h2M7 12h2M7 16h2M15 13h2M15 17h2",
  },
];

export function MenuPrincipal() {
  const caminho = usePathname();

  return (
    <nav aria-label="Principal" className="ml-auto flex gap-2">
      {itens.map((item) => {
        const ativo = item.ativo(caminho);
        return (
          <Link
            key={item.rotulo}
            href={item.href}
            aria-current={ativo ? "page" : undefined}
            className={`flex h-14 w-20 flex-col items-center justify-center gap-1 rounded-lg border-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              ativo ? "border-turquesa bg-turquesa/15 text-white" : "border-transparent text-white/75 hover:bg-white/10 hover:text-white"
            }`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`size-5 ${ativo ? "text-turquesa" : ""}`}
            >
              <path d={item.icone} />
            </svg>
            {item.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
