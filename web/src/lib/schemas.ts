import { z } from "zod";
import { cnpjValido, formatarQuantidade, paraNumero, paraQuantidade, ESTOQUE_MAXIMO, PRECO_MAXIMO, QUANTIDADE_MAXIMA } from "./mascaras";

// Confere os dados na tela, para o erro aparecer antes do envio. A API confere tudo de novo.
const precoSchema = z
  .string()
  .transform(paraNumero)
  .refine((preco) => preco >= 0.01 && preco <= PRECO_MAXIMO, "Preço deve estar entre 0,01 e 9.999.999,99.");

export const cnpjSchema = z.string().refine(cnpjValido, "CNPJ inválido.");

const nomeSchema = z.string().trim().min(1, "Informe o nome.").max(150, "Nome deve ter até 150 caracteres.");

export const clienteSchema = z.object({
  cnpj: cnpjSchema,
  nome: nomeSchema,
  email: z.string().trim().email("E-mail inválido.").max(254, "E-mail deve ter até 254 caracteres."),
});

export const produtoSchema = z.object({
  nome: nomeSchema,
  preco: precoSchema,
  estoque: z
    .string()
    // Aceita "1000" e "1.000". Em "1,5" ou "1.5", mostra o erro, em vez de entender 15.
    .regex(/^(\d+|\d{1,3}(\.\d{3})+)$/, "Estoque deve ser um número inteiro.")
    .transform(paraQuantidade)
    .refine((n) => n <= ESTOQUE_MAXIMO, `Estoque deve estar entre 0 e ${formatarQuantidade(ESTOQUE_MAXIMO)}.`),
});

export const itemSchema = z.object({
  codProduto: z.number().int().positive(),
  quantidade: z
    .string()
    .regex(/^\d+$/, "Quantidade deve ser um número inteiro.")
    .transform(Number)
    .refine((n) => n >= 1 && n <= QUANTIDADE_MAXIMA, `Quantidade deve estar entre 1 e ${formatarQuantidade(QUANTIDADE_MAXIMA)}.`),
  precoUnitario: precoSchema,
});
