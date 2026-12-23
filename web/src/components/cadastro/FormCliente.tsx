"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { CampoCnpj } from "@/components/ui/CampoCnpj";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/hooks/useToast";
import { api, ApiError, mensagemDeErro } from "@/lib/api";
import { clienteSchema } from "@/lib/schemas";

type Dados = z.infer<typeof clienteSchema>;
export function FormCliente() {
  const { avisarSucesso, avisarErro } = useToast();
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({ resolver: zodResolver(clienteSchema), defaultValues: { cnpj: "", nome: "", email: "" } });

  async function enviar(dados: Dados) {
    try {
      await api.criarCliente(dados);
      avisarSucesso("Cliente cadastrado.");
      reset();
    } catch (e) {
      // O erro de CNPJ repetido (409) aparece no próprio campo. Os outros aparecem no aviso.
      if (e instanceof ApiError && e.status === 409) setError("cnpj", { message: e.message });
      else avisarErro(mensagemDeErro(e));
    }
  }

  return (
    <form
      onSubmit={handleSubmit(enviar)}
      noValidate
      className="flex w-full flex-col gap-4 [&_input]:w-full"
    >
      <CampoCnpj control={control} name="cnpj" label="CNPJ" />
      <Input label="Nome" autoComplete="organization" erro={errors.nome?.message} {...register("nome")} />
      <Input label="E-mail" type="email" autoComplete="email" erro={errors.email?.message} {...register("email")} />
      <div className="flex justify-end">
        <Button type="submit" carregando={isSubmitting}>
          Cadastrar cliente
        </Button>
      </div>
    </form>
  );
}
