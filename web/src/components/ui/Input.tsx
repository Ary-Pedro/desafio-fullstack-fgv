import { useId, type ComponentProps } from "react";

type Props = ComponentProps<"input"> & { label: string; error?: string };

export function Input({ label, error, id, className = "", ...props }: Props) {
  const gerado = useId();
  const campo = id ?? gerado;
  const erroId = `${campo}-erro`;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={campo} className="text-sm font-medium text-texto">{label}</label>
      <input
        id={campo}
        aria-invalid={!!error || undefined}
        aria-describedby={error ? erroId : undefined}
        className={`h-10 rounded-lg border bg-cartao px-3 text-sm text-texto tabular-nums focus-visible:outline-2 focus-visible:outline-link disabled:opacity-50 ${error ? "border-perigo" : "border-borda"} ${className}`}
        {...props}
      />
      {error && <p id={erroId} className="text-sm text-perigo">{error}</p>}
    </div>
  );
}
