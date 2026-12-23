"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/hooks/useToast";
import { api, mensagemDeErro } from "@/lib/api";
import { mascaraMoeda } from "@/lib/mascaras";
import { produtoSchema } from "@/lib/schemas";

// No formulário os valores são texto e, depois de validados, viram número.
// Por isso há um tipo para a entrada e outro para a saída.
type Entrada = z.input<typeof produtoSchema>;
type Saida = z.output<typeof produtoSchema>;
export function FormProduto({ aoCadastrar }: { aoCadastrar?: () => void }) {
  const { avisarSucesso, avisarErro } = useToast();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Entrada, unknown, Saida>({
    resolver: zodResolver(produtoSchema),
    defaultValues: { nome: "", preco: "", estoque: "" },
  });

  async function enviar(dados: Saida) {
    try {
      await api.criarProduto(dados);
      avisarSucesso("Produto cadastrado.");
      reset();
      aoCadastrar?.();
    } catch (e) {
      avisarErro(mensagemDeErro(e));
    }
  }

  return (
    <form
      onSubmit={handleSubmit(enviar)}
      noValidate
      className="flex w-full flex-col gap-4 [&_input]:w-full"
    >
      <Input label="Nome" erro={errors.nome?.message} {...register("nome")} />
      <Controller
        control={control}
        name="preco"
        render={({ field }) => (
          <Input
            label="Preço (R$)"
            inputMode="decimal"
            name={field.name}
            ref={field.ref}
            value={field.value}
            onChange={(e) => field.onChange(mascaraMoeda(e.target.value))}
            onBlur={field.onBlur}
            erro={errors.preco?.message}
          />
        )}
      />
      <Input
        label="Estoque inicial"
        inputMode="numeric"
        erro={errors.estoque?.message}
        {...register("estoque")}
      />
      <div className="flex justify-end">
        <Button type="submit" carregando={isSubmitting}>
          Cadastrar produto
        </Button>
      </div>
    </form>
  );
}
