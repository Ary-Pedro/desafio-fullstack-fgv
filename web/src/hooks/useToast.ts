import { toast } from "sonner";

export function useToast() {
  return {
    sucesso: (mensagem: string) => toast.success(mensagem),
    erro: (mensagem: string) => toast.error(mensagem),
  };
}
