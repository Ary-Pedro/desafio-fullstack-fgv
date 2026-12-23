const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function mascaraCnpj(texto: string): string {
  const c = texto.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 14);
  return c
    .replace(/^(\w{2})(\w)/, "$1.$2")
    .replace(/^(\w{2})\.(\w{3})(\w)/, "$1.$2.$3")
    .replace(/\.(\w{3})(\w)/, ".$1/$2")
    .replace(/(\w{4})(\w)/, "$1-$2");
}

// Calcula os dígitos verificadores do CNPJ com a mesma conta da API (Models/Cnpj.cs).
// Cada caractere vale o seu código ASCII menos 48, o que serve para números e para as letras do CNPJ alfanumérico.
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

// O que é digitado entra como centavos: "1234" vira "12,34", e "123456" vira "1.234,56".
// Aceita até 9 dígitos, que é o limite do preço.
export function mascaraMoeda(texto: string): string {
  const digitos = texto.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 9);
  if (!digitos) return "";
  const n = Number(digitos) / 100;
  return n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Limites iguais aos da API (Models/Limites.cs).
export const PRECO_MAXIMO = 9999999.99;
export const QUANTIDADE_MAXIMA = 100000;
export const ESTOQUE_MAXIMO = 1000000;
export const BUSCA_TAMANHO = 150;

// Texto abaixo do campo de quantidade: mostra o intervalo aceito, ou só o máximo quando ele é atingido.
export function dicaQuantidade(texto: string, disponivel: number): string {
  if (disponivel < 1) return ""; // o produto já aparece como "Sem estoque"
  const maximo = formatarQuantidade(Math.min(disponivel, QUANTIDADE_MAXIMA));
  return texto === maximo ? `Máx. ${maximo}` : `1 a ${maximo}`;
}

// Coloca o ponto de milhar ("100000" vira "100.000") e não deixa passar do máximo. Vazio ou 0 vira texto vazio.
export function mascaraQuantidade(texto: string, maximo = Infinity): string {
  const digitos = texto.replace(/\D/g, "").replace(/^0+/, "");
  if (!digitos) return "";
  return formatarQuantidade(Math.min(Number(digitos), maximo, QUANTIDADE_MAXIMA));
}

export function formatarQuantidade(numero: number): string {
  return numero.toLocaleString("pt-BR");
}

// Transforma o texto do campo ("1.000") em número.
export function paraQuantidade(texto: string): number {
  return Number(texto.replace(/\D/g, ""));
}

export function paraNumero(texto: string): number {
  return Number(texto.replace(/\./g, "").replace(",", "."));
}

export function formatarMoeda(numero: number): string {
  return moeda.format(numero);
}

// Data sem hora só muda de formato. Data com hora também é convertida para o horário de Brasília.
export function formatarData(iso: string): string {
  const pura = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (pura) return `${pura[3]}/${pura[2]}/${pura[1]}`;
  return new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}
