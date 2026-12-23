const PESOS_1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const PESOS_2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

function digitoVerificador(numeros: number[], pesos: number[]): number {
  const resto = numeros.reduce((soma, n, i) => soma + n * pesos[i], 0) % 11;
  return resto < 2 ? 0 : 11 - resto;
}

let sequencia = 0;
/** CNPJ numérico válido e inédito nesta execução (raiz de 12 dígitos + 2 verificadores). */
export function cnpjNovo(): string {
  sequencia += 1;
  const raiz = (String(Date.now() % 100000).padStart(5, "0") + String(sequencia).padStart(3, "0") + "0001")
    .split("")
    .map(Number);
  const d1 = digitoVerificador(raiz, PESOS_1);
  const d2 = digitoVerificador([...raiz, d1], PESOS_2);
  return raiz.join("") + d1 + d2;
}

export const mascararCnpj = (c: string) =>
  `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}`;

// Mesmo formato da tela (Intl pt-BR, com espaço não separável entre R$ e o número).
const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const reais = (valor: number) => moeda.format(valor);

const diaFormato = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" });
/** Dia AAAA-MM-DD no fuso de Brasília, deslocado em dias. */
export function diaSP(deslocamento = 0): string {
  return diaFormato.format(new Date(Date.now() + deslocamento * 86_400_000));
}
