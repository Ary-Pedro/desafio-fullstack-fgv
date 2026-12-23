import type { Metadata } from "next";
import { TelaPedidos } from "@/components/telas/TelaPedidos";

export const metadata: Metadata = { title: "Pedidos · FGV Conhecimento" };

// A tela lê o filtro do endereço, que muda a cada acesso. Por isso, a página não pode ficar pronta desde o build.
export const dynamic = "force-dynamic";

export default function Page() {
  return <TelaPedidos />;
}
