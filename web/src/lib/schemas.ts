import { z } from "zod";
import { cnpjValido, formatarQuantidade, paraNumero, TETO_ESTOQUE, TETO_PRECO, TETO_QUANTIDADE } from "./masks";

// Confere os dados na tela, para o erro aparecer antes do envio. A API confere tudo de novo.
const precoSchema = z
  .string()
  .refine((texto) => paraNumero(texto) >= 0.01, "Preço deve ser no mínimo R$ 0,01.")
  .refine((texto) => paraNumero(texto) <= TETO_PRECO, "Preço acima do limite do sistema.")
  .transform(paraNumero);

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
    .regex(/^\d+$/, "Estoque deve ser um número inteiro.")
    .transform(Number)
    .refine((n) => n <= TETO_ESTOQUE, `Estoque deve ser no máximo ${formatarQuantidade(TETO_ESTOQUE)}.`),
});

export const itemSchema = z.object({
  codProduto: z.number().int().positive(),
  quantidade: z
    .string()
    .regex(/^\d+$/, "Quantidade deve ser um número inteiro.")
    .transform(Number)
    .refine((n) => n >= 1 && n <= TETO_QUANTIDADE, `Quantidade deve ficar entre 1 e ${formatarQuantidade(TETO_QUANTIDADE)}.`),
  precoUnitario: precoSchema,
});
