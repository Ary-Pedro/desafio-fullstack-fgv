import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Google_Sans_Flex } from "next/font/google";
import { MenuPrincipal } from "@/components/ui/MenuPrincipal";
import { ToastProvider } from "@/components/ui/ToastProvider";
import "./globals.css";

const fonte = Google_Sans_Flex({ variable: "--font-fonte", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Sistema de Vendas · FGV Conhecimento",
  description: "Projeto de candidatura. Não é um sistema oficial da FGV.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${fonte.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-fundo text-texto">
        <ToastProvider>
          <header className="bg-primaria text-white">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-6 py-2">
              <Link href="/" aria-label="FGV Conhecimento: ir para os pedidos" className="rounded focus-visible:outline-2 focus-visible:outline-white"><Image src="/logo-fgv-conhecimento.png" alt="FGV Conhecimento" width={330} height={24} priority className="h-auto w-[220px]" /></Link>
              <span className="border-l border-turquesa pl-4 font-semibold">Sistema de Vendas</span>
              <MenuPrincipal />
            </div>
          </header>
          <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">{children}</main>
          <footer className="border-t border-borda bg-cartao px-6 py-4 text-center text-sm text-texto-secundario">
            Projeto de candidatura. Não é um sistema oficial da FGV.
          </footer>
        </ToastProvider>
      </body>
    </html>
  );
}
