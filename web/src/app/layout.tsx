import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Google_Sans_Flex } from "next/font/google";
import { MenuPrincipal } from "@/components/ui/MenuPrincipal";
import { ToastProvider } from "@/components/ui/ToastProvider";
import "./globals.css";

// O Next não conhece as medidas desta fonte. A fonte usada enquanto ela carrega é ajustada em globals.css.
const fonte = Google_Sans_Flex({ variable: "--font-fonte", subsets: ["latin"], adjustFontFallback: false, fallback: ["Reserva Sans Flex"] });

export const metadata: Metadata = {
  title: { default: "Sistema de Vendas · FGV Conhecimento", template: "%s · FGV Conhecimento" },
  description: "Projeto de candidatura. Não é um sistema oficial da FGV.",
  // Na Vercel, pede aos buscadores que não listem o site, porque ele usa a marca da FGV sem ser oficial.
  robots: process.env.VERCEL ? { index: false, follow: false } : undefined,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${fonte.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-fundo text-texto">
        <ToastProvider>
          {/* Link que só aparece ao navegar pelo teclado. Leva direto ao conteúdo, sem passar pelo menu. */}
          <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-cartao focus:px-4 focus:py-2 focus:font-semibold focus:text-primaria focus:outline-2 focus:outline-link">
            Pular para o conteúdo
          </a>
          <header className="bg-primaria text-white print:hidden">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-6 py-2">
              <Link href="/" aria-label="FGV Conhecimento: ir para os pedidos" className="rounded focus-visible:outline-2 focus-visible:outline-white"><Image src="/logo-fgv-conhecimento.png" alt="FGV Conhecimento" width={330} height={24} priority className="h-auto w-[220px]" /></Link>
              <span className="border-l border-turquesa pl-4 font-semibold">Sistema de Vendas</span>
              <MenuPrincipal />
            </div>
          </header>
          <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">{children}</main>
          <footer className="print:hidden border-t border-borda bg-cartao px-6 py-4 text-center text-sm text-texto-secundario">
            Projeto de candidatura. Não é um sistema oficial da FGV.
          </footer>
        </ToastProvider>
      </body>
    </html>
  );
}
