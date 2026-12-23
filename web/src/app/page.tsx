import type { Metadata } from "next";
import { TelaPedidos } from "@/components/telas/TelaPedidos";

// O layout só completa o título das outras páginas. Nesta, que fica na mesma pasta que ele, o título vai inteiro.
export const metadata: Metadata = { title: "Pedidos · FGV Conhecimento" };

// A tela lê o filtro do endereço, que muda a cada acesso. Por isso, a página não pode ficar pronta desde o build.
export const dynamic = "force-dynamic";

export default function Page() {
  return <TelaPedidos />;
}
