import type { Metadata } from "next";
import { TelaNovoCliente } from "@/components/telas/TelaNovoCliente";

export const metadata: Metadata = { title: "Clientes" };

export default function Page() {
  return <TelaNovoCliente />;
}
