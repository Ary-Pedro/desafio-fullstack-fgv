import { useId, type ComponentProps } from "react";

type Props = ComponentProps<"input"> & { label: string; erro?: string; dica?: string };

export function Input({ label, erro, dica, id, className = "", ...props }: Props) {
  const gerado = useId();
  const campo = id ?? gerado;
  const erroId = `${campo}-erro`;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={campo} className="text-sm font-medium text-texto">{label}</label>
      <input
        id={campo}
        aria-invalid={!!erro || undefined}
        aria-describedby={erro || dica ? erroId : undefined}
        className={`h-10 rounded-lg border bg-cartao px-3 text-sm text-texto tabular-nums focus-visible:outline-2 focus-visible:outline-link disabled:opacity-50 ${erro ? "border-perigo" : "border-borda"} ${className}`}
        {...props}
      />
      {/* Reserva uma linha para a dica ou o erro. Assim, o que está abaixo não se move quando o texto aparece. */}
      {(erro || dica !== undefined) && (
        <p id={erroId} title={erro ? undefined : dica} className={`min-h-5 w-0 min-w-full text-sm ${erro ? "text-perigo" : "truncate text-texto-secundario"}`}>
          {erro ?? dica}
        </p>
      )}
    </div>
  );
}
