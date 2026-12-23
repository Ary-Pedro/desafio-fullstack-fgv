import type { FiltroPedidos } from "@/lib/types";

// Aceita aaaa-mm-dd ou dd/mm/aaaa e devolve sempre aaaa-mm-dd, o formato do campo de data.
function data(valor: string | null) {
  const iso = valor?.replace(/^(\d{2})\/(\d{2})\/(\d{4})$/, "$3-$2-$1");
  return iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso : undefined;
}

export const inteiroPositivo = (valor: string | null) => (valor && /^[1-9]\d{0,8}$/.test(valor) ? Number(valor) : undefined);

// Qualquer pessoa pode editar o endereço da página, então valor fora do formato esperado é ignorado.
export function filtroDoEndereco(parametros: URLSearchParams): FiltroPedidos {
  return {
    dataInicio: data(parametros.get("dataInicio")),
    dataFim: data(parametros.get("dataFim")),
    codCliente: inteiroPositivo(parametros.get("codCliente")),
    page: inteiroPositivo(parametros.get("page")) ?? 1,
  };
}

export function enderecoDoFiltro({ dataInicio, dataFim, codCliente, page }: FiltroPedidos): string {
  const parametros = new URLSearchParams();
  if (dataInicio) parametros.set("dataInicio", dataInicio);
  if (dataFim) parametros.set("dataFim", dataFim);
  if (codCliente) parametros.set("codCliente", String(codCliente));
  if (page && page > 1) parametros.set("page", String(page));
  const texto = parametros.toString();
  return texto ? `/?${texto}` : "/";
}
