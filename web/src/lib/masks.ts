const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function mascaraCnpj(texto: string): string {
  const c = texto.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 14);
  return c
    .replace(/^(\w{2})(\w)/, "$1.$2")
    .replace(/^(\w{2})\.(\w{3})(\w)/, "$1.$2.$3")
    .replace(/\.(\w{3})(\w)/, ".$1/$2")
    .replace(/(\w{4})(\w)/, "$1-$2");
}

// Digitos viram centavos: "1234" -> "12,34"; "123456" -> "1.234,56".
export function mascaraMoeda(texto: string): string {
  const digitos = texto.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  if (!digitos) return "";
  const n = Number(digitos) / 100;
  return n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function paraNumero(texto: string): number {
  return Number(texto.replace(/\./g, "").replace(",", "."));
}

export function formatarMoeda(numero: number): string {
  return moeda.format(numero);
}

// Data pura (AAAA-MM-DD) vai direto; data com hora converte para o fuso de Brasília.
export function formatarData(iso: string): string {
  const pura = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (pura) return `${pura[3]}/${pura[2]}/${pura[1]}`;
  return new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}
