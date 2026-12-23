import type { Metadata } from "next";
import { TelaPedidos } from "@/components/telas/TelaPedidos";

export const metadata: Metadata = { title: "Pedidos · FGV Conhecimento" };

export default function Page() {
  return <TelaPedidos />;
}
