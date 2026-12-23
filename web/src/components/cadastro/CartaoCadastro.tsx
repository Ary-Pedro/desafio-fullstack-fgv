import Image from "next/image";

type Props = {
  titulo: string;
  descricao: string;
  ilustracao: string;
  imagemADireita?: boolean;
  children: React.ReactNode;
};

// Ilustrações de unDraw (undraw.co/license: uso livre, sem crédito), recoloridas para a marca.
export function CartaoCadastro({ titulo, descricao, ilustracao, imagemADireita = false, children }: Props) {
  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold">{titulo}</h1>
        <p className="mt-1 text-sm text-texto-secundario">{descricao}</p>
      </header>
      <div
        className={`flex flex-col overflow-hidden rounded-lg border border-borda bg-cartao ${imagemADireita ? "md:flex-row-reverse" : "md:flex-row"}`}
      >
        <div
          className={`flex items-center justify-center border-b border-borda bg-fundo p-6 md:w-1/2 md:border-b-0 md:p-10 ${imagemADireita ? "md:border-l" : "md:border-r"}`}
        >
          <Image src={ilustracao} alt="" width={480} height={360} priority className="h-36 w-full md:h-72" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center p-5 md:p-8">{children}</div>
      </div>
    </div>
  );
}
