import type { ComponentProps } from "react";

type Variante = "primary" | "secondary" | "danger";

const estilos: Record<Variante, string> = {
  primary: "bg-primaria text-white hover:bg-primaria-hover",
  secondary: "border border-borda bg-cartao text-texto hover:bg-fundo",
  danger: "bg-perigo text-white hover:opacity-90",
};

type Props = ComponentProps<"button"> & { variante?: Variante; carregando?: boolean };

export function Button({ variante = "primary", carregando = false, className = "", children, onClick, ...props }: Props) {
  return (
    <button
      {...props}
      // Carregando não usa `disabled`: o botão perderia o foco do teclado. O clique é só ignorado.
      onClick={(e) => (carregando ? e.preventDefault() : onClick?.(e))}
      aria-busy={carregando || undefined}
      aria-disabled={carregando || props["aria-disabled"]}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link disabled:cursor-not-allowed disabled:opacity-50 aria-busy:cursor-progress aria-busy:opacity-50 ${estilos[variante]} ${className}`}
    >
      {carregando && <span aria-hidden className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  );
}
