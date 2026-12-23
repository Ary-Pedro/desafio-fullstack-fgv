"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { CampoCnpj } from "@/components/ui/CampoCnpj";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/hooks/useToast";
import { api, ApiError, mensagemDeErro } from "@/lib/api";
import { cnpjSchema } from "@/lib/schemas";

const schema = z.object({ cnpj: cnpjSchema });
type Dados = z.infer<typeof schema>;

type Props = { aberto: boolean; aoFechar: () => void };

export function NovoPedidoModal({ aberto, aoFechar }: Props) {
  const router = useRouter();
  const { avisarSucesso } = useToast();
  const [semCadastro, setSemCadastro] = useState(false);
  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { isSubmitting },
  } = useForm<Dados>({ resolver: zodResolver(schema), defaultValues: { cnpj: "" } });

  function fechar() {
    reset();
    setSemCadastro(false);
    aoFechar();
  }

  async function enviar({ cnpj }: Dados) {
    setSemCadastro(false);
    try {
      const pedido = await api.criarPedido(cnpj);
      avisarSucesso("Pedido aberto.");
      reset();
      aoFechar();
      router.push(`/pedidos/${pedido.codPedido}/editar`);
    } catch (e) {
      // 404 significa que o CNPJ não tem cadastro. Nesse caso, mostra o link para cadastrar o cliente.
      setSemCadastro(e instanceof ApiError && e.status === 404);
      setError("cnpj", { message: mensagemDeErro(e) });
    }
  }

  // Enquanto o pedido está sendo criado, a janela não fecha.
  // Se fechasse, a pessoa acharia que cancelou, mas o pedido seria criado mesmo assim.
  return (
    <Modal aberto={aberto} titulo="Novo pedido" aoFechar={isSubmitting ? () => {} : fechar}>
      <form onSubmit={handleSubmit(enviar)} noValidate className="flex flex-col gap-4">
        <CampoCnpj control={control} name="cnpj" label="CNPJ do cliente" placeholder="00.000.000/0000-00" />
        {semCadastro && (
          <p className="text-sm text-texto-secundario">
            Cadastre o cliente primeiro:{" "}
            <Link href="/clientes/novo" className="text-link underline">
              cadastrar cliente
            </Link>
            .
          </p>
        )}
        <div className="flex justify-end gap-3">
          <Button variante="secondary" type="button" onClick={fechar} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" carregando={isSubmitting}>
            Abrir pedido
          </Button>
        </div>
      </form>
    </Modal>
  );
}
