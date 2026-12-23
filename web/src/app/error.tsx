"use client";

import { Button } from "@/components/ui/Button";

// Aparece quando uma tela falha por um erro inesperado, no lugar de uma página em branco.
export default function Erro({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="py-16 text-center">
      <h1 className="text-2xl font-semibold">Algo deu errado</h1>
      <p className="mt-2 text-texto-secundario">Tente novamente. Se continuar, confira se a API está no ar.</p>
      <div className="mt-6 flex justify-center">
        <Button onClick={reset}>Tentar novamente</Button>
      </div>
    </div>
  );
}
