import type { ComponentProps } from "react";

type Variante = "primary" | "secondary" | "danger" | "soft" | "danger-soft";

const estilos: Record<Variante, string> = {
  primary: "bg-primaria text-white hover:bg-primaria-hover",
  secondary: "border border-borda bg-cartao text-texto hover:bg-fundo",
  danger: "bg-perigo text-white hover:opacity-90",
  soft: "border border-suave-borda bg-cartao text-suave hover:border-suave/60 hover:bg-suave-fundo",
  "danger-soft": "border border-perigo-suave-borda bg-cartao text-perigo-suave hover:border-perigo-suave/60 hover:bg-perigo-suave-fundo",
};

type Props = ComponentProps<"button"> & { variante?: Variante; carregando?: boolean };

export function Button({ variante = "primary", carregando = false, className = "", children, onClick, ...props }: Props) {
  return (
    <button
      {...props}
      // Durante o carregamento, o clique é ignorado. Não usa disabled porque o botão perderia o foco do teclado.
      onClick={(e) => (carregando ? e.preventDefault() : onClick?.(e))}
      aria-busy={carregando || undefined}
      aria-disabled={carregando || props["aria-disabled"]}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:opacity-50 aria-busy:cursor-progress ${estilos[variante]} ${className}`}
    >
      {carregando && <span aria-hidden className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  );
}
