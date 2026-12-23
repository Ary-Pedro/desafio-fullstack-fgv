import { Button } from "./Button";
import { Modal } from "./Modal";

type Props = {
  aberto: boolean;
  titulo: string;
  mensagem: string;
  rotuloConfirmar: string;
  carregando?: boolean;
  aoConfirmar: () => void;
  aoCancelar: () => void;
};

export function ConfirmDialog({ aberto, titulo, mensagem, rotuloConfirmar, carregando = false, aoConfirmar, aoCancelar }: Props) {
  // Durante o envio, não dá para fechar nem cancelar, porque a API já pode ter feito a ação.
  return (
    <Modal aberto={aberto} titulo={titulo} aoFechar={carregando ? () => {} : aoCancelar}>
      <p className="text-sm text-texto-secundario">{mensagem}</p>
      <div className="mt-6 flex justify-end gap-3">
        <Button variante="secondary" onClick={aoCancelar} disabled={carregando}>Cancelar</Button>
        <Button variante="danger" onClick={aoConfirmar} carregando={carregando}>{rotuloConfirmar}</Button>
      </div>
    </Modal>
  );
}
