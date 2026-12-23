import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Google_Sans_Flex } from "next/font/google";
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
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-3 px-6 py-4">
              <Image src="/logo-fgv-conhecimento.png" alt="FGV Conhecimento" width={330} height={24} priority className="h-auto w-[220px]" />
              <span className="border-l border-turquesa pl-4 font-semibold">Sistema de Vendas</span>
              <nav aria-label="Principal" className="ml-auto flex gap-5 text-sm">
                <Link href="/" className="hover:underline">Pedidos</Link>
                <Link href="/produtos/novo" className="hover:underline">Produtos</Link>
                <Link href="/clientes/novo" className="hover:underline">Clientes</Link>
              </nav>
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
