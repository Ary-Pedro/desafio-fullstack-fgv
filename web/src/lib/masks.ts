const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function mascaraCnpj(texto: string): string {
  const c = texto.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 14);
  return c
    .replace(/^(\w{2})(\w)/, "$1.$2")
    .replace(/^(\w{2})\.(\w{3})(\w)/, "$1.$2.$3")
    .replace(/\.(\w{3})(\w)/, ".$1/$2")
    .replace(/(\w{4})(\w)/, "$1-$2");
}

// Dígitos verificadores, o mesmo cálculo da API (Models/Cnpj.cs). Cada caractere vale ASCII - 48,
// o que atende o CNPJ numérico e o alfanumérico de 2026.
const PESOS_CNPJ = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

function digitoCnpj(cnpj: string, pesos: number[]): number {
  const resto = pesos.reduce((soma, peso, i) => soma + (cnpj.charCodeAt(i) - 48) * peso, 0) % 11;
  return resto < 2 ? 0 : 11 - resto;
}

export function cnpjValido(texto: string): boolean {
  const c = texto.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  if (c.length !== 14 || /^(.)\1{13}$/.test(c)) return false;
  // O 1º dígito usa os 12 primeiros caracteres; o 2º, os 13 primeiros.
  return String(digitoCnpj(c, PESOS_CNPJ.slice(1))) === c[12] && String(digitoCnpj(c, PESOS_CNPJ)) === c[13];
}

// Dígitos viram centavos: "1234" -> "12,34"; "123456" -> "1.234,56". Acima de 9 dígitos (o teto do preço), ignora.
export function mascaraMoeda(texto: string): string {
  const digitos = texto.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 9);
  if (!digitos) return "";
  const n = Number(digitos) / 100;
  return n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Teto do preço unitário: escolha do projeto (não vem do PDF). Com quantidade até 100.000, o total cabe no
// DECIMAL(18,2) e o JavaScript não perde precisão.
export const TETO_PRECO = 9999999.99;
export const TETO_QUANTIDADE = 100000;

// Dica sob o campo de quantidade: o intervalo aceito, ou o máximo quando o campo chega nele.
export function dicaQuantidade(texto: string, disponivel: number): string {
  if (disponivel < 1) return ""; // o produto já aparece como "Sem estoque"
  const teto = formatarQuantidade(Math.min(disponivel, TETO_QUANTIDADE));
  return texto === teto ? `Máx. ${teto}` : `1 a ${teto}`;
}

// Exibe com separador de milhar pt-BR ("100000" -> "100.000"); trava em `maximo` e em TETO_QUANTIDADE. Vazio ou 0 vira "".
export function mascaraQuantidade(texto: string, maximo = Infinity): string {
  const digitos = texto.replace(/\D/g, "").replace(/^0+/, "");
  if (!digitos) return "";
  return formatarQuantidade(Math.min(Number(digitos), maximo, TETO_QUANTIDADE));
}

export function formatarQuantidade(numero: number): string {
  return numero.toLocaleString("pt-BR");
}

// Lê o texto exibido ("1.000") como inteiro; remove os pontos antes de converter.
export function paraQuantidade(texto: string): number {
  return Number(texto.replace(/\D/g, ""));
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
