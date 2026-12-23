import type { FiltroPedidos } from "@/lib/types";

export type Parametros = Record<string, string | string[] | undefined>;

// Aceita aaaa-mm-dd ou dd/mm/aaaa e devolve sempre aaaa-mm-dd, o formato do campo de data.
function data(valor: unknown) {
  if (typeof valor !== "string") return undefined;
  const iso = valor.replace(/^(\d{2})\/(\d{2})\/(\d{4})$/, "$3-$2-$1");
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso : undefined;
}
const inteiroPositivo = (valor: unknown) => (typeof valor === "string" && /^[1-9]\d{0,8}$/.test(valor) ? Number(valor) : undefined);

// Qualquer pessoa pode editar o endereço da página, então valor fora do formato esperado é ignorado.
export function filtroDoEndereco({ dataInicio, dataFim, codCliente, page }: Parametros): FiltroPedidos {
  return {
    dataInicio: data(dataInicio),
    dataFim: data(dataFim),
    codCliente: inteiroPositivo(codCliente),
    page: inteiroPositivo(page) ?? 1,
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
