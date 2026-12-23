const PESOS_1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const PESOS_2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

function digitoVerificador(numeros: number[], pesos: number[]): number {
  const resto = numeros.reduce((soma, n, i) => soma + n * pesos[i], 0) % 11;
  return resto < 2 ? 0 : 11 - resto;
}

let sequencia = 0;
function cnpjInedito(final: string): string {
  sequencia += 1;
  // O primeiro dígito separa os testes que rodam ao mesmo tempo, porque cada processo tem a própria sequência.
  const processo = process.env.TEST_PARALLEL_INDEX ?? "0";
  const raiz = processo + String(Date.now() % 10000).padStart(4, "0") + String(sequencia).padStart(3, "0") + final;
  // Na conta dos dígitos, cada caractere vale o seu código ASCII menos 48.
  const valores = [...raiz].map((c) => c.charCodeAt(0) - 48);
  const d1 = digitoVerificador(valores, PESOS_1);
  const d2 = digitoVerificador([...valores, d1], PESOS_2);
  return raiz + d1 + d2;
}
/** CNPJ válido e inédito nesta execução (raiz de 12 caracteres + 2 dígitos verificadores). */
export const cnpjNovo = () => cnpjInedito("0001");
export const cnpjComLetras = () => cnpjInedito("0A1Z");
/** Texto inédito para compor nomes: os 8 primeiros caracteres, que mudam de um CNPJ para outro. */
export const marcaNova = () => cnpjNovo().slice(0, 8);

export const mascararCnpj = (c: string) =>
  `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}`;

// Escreve o valor igual à tela, que usa um espaço especial entre R$ e o número.
const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const reais = (valor: number) => moeda.format(valor);

const diaFormato = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" });
/** Dia AAAA-MM-DD no fuso de Brasília, deslocado em dias. */
export function diaSP(deslocamento = 0): string {
  return diaFormato.format(new Date(Date.now() + deslocamento * 86_400_000));
}
