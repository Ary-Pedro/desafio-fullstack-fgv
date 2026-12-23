import { Button } from "./Button";
import { Modal } from "./Modal";

type Props = {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({ isOpen, title, message, confirmLabel, isLoading = false, onConfirm, onCancel }: Props) {
  return (
    <Modal isOpen={isOpen} title={title} onClose={isLoading ? () => {} : onCancel}>
      <p className="text-sm text-texto-secundario">{message}</p>
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="secondary" onClick={onCancel} disabled={isLoading}>Cancelar</Button>
        <Button variant="danger" onClick={onConfirm} isLoading={isLoading}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
}
