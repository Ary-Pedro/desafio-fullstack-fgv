import Link from "next/link";

export default function NaoEncontrado() {
  return (
    <div className="py-16 text-center">
      <h1 className="text-2xl font-semibold">Página não encontrada</h1>
      <p className="mt-2 text-texto-secundario">O endereço não existe ou o registro foi removido.</p>
      <Link href="/" className="mt-6 inline-block text-link hover:underline">Voltar para pedidos</Link>
    </div>
  );
}
