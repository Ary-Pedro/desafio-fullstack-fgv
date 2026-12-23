import { z } from "zod";
import { paraNumero } from "./masks";

const faixaPreco = (texto: string) => {
  const n = paraNumero(texto);
  return n >= 0.01 && n <= 9999999.99;
};

export const cnpjSchema = z
  .string()
  .refine((v) => v.replace(/[^a-zA-Z0-9]/g, "").length === 14, "CNPJ inválido.");

const nomeSchema = z.string().trim().min(1, "Informe o nome.").max(150, "Nome deve ter até 150 caracteres.");

export const clienteSchema = z.object({
  cnpj: cnpjSchema,
  nome: nomeSchema,
  email: z.string().trim().email("E-mail inválido.").max(254, "E-mail deve ter até 254 caracteres."),
});

export const produtoSchema = z.object({
  nome: nomeSchema,
  preco: z
    .string()
    .refine(faixaPreco, "Preço deve ficar entre R$ 0,01 e R$ 9.999.999,99.")
    .transform(paraNumero),
  estoque: z
    .string()
    .regex(/^\d+$/, "Estoque deve ser um número inteiro.")
    .transform(Number)
    .refine((n) => n <= 1000000, "Estoque deve ser no máximo 1.000.000."),
});

export const itemSchema = z.object({
  codProduto: z.number().int().positive(),
  quantidade: z
    .string()
    .regex(/^\d+$/, "Quantidade deve ser um número inteiro.")
    .transform(Number)
    .refine((n) => n >= 1 && n <= 100000, "Quantidade deve ficar entre 1 e 100.000."),
  precoUnitario: z
    .string()
    .refine(faixaPreco, "Preço deve ficar entre R$ 0,01 e R$ 9.999.999,99.")
    .transform(paraNumero),
});
