import { test } from "@playwright/test";
import { esperarRecusa, type Recusa } from "../../support";

// Erros que valem para todas as rotas do mesmo tipo: corpo malfeito, código que não é número e página fora do limite.

const JSON_TIPO = { "Content-Type": "application/json" };

const comCorpo: Pick<Recusa, "metodo" | "rota">[] = [
  { metodo: "post", rota: "/api/clientes" },
  { metodo: "post", rota: "/api/produtos" },
  { metodo: "post", rota: "/api/produtos/1/estoque" },
  { metodo: "post", rota: "/api/pedidos" },
  { metodo: "post", rota: "/api/pedidos/1/itens" },
  { metodo: "put", rota: "/api/pedidos/1/itens/1" },
];

for (const alvo of comCorpo) {
  test(`${alvo.metodo.toUpperCase()} ${alvo.rota}: corpo malfeito é recusado`, async ({ request }) => {
    // Buffer envia o texto como está. Um texto comum seria convertido em JSON válido antes de sair.
    const enviar = (corpo: string | undefined, status: number, mensagem: string, cabecalhos = JSON_TIPO) =>
      esperarRecusa(request, { ...alvo, corpo: corpo === undefined ? undefined : Buffer.from(corpo), cabecalhos, status, mensagem });
    await enviar(undefined, 400, "Envie o corpo da requisição em JSON.");
    await enviar("{", 400, "O corpo da requisição não é um JSON válido.");
    await enviar("[]", 400, "O corpo da requisição deve ser um objeto JSON.");
    await enviar("{}", 415, "Formato não aceito: envie JSON", { "Content-Type": "text/plain" });
  });
}

const comCodigo: (Pick<Recusa, "metodo" | "corpo"> & { rota: (codigo: string) => string; campo: string })[] = [
  { metodo: "get", rota: (c) => `/api/clientes/${c}`, campo: "id" },
  { metodo: "get", rota: (c) => `/api/produtos/${c}`, campo: "id" },
  { metodo: "post", rota: (c) => `/api/produtos/${c}/estoque`, corpo: { quantidade: 1 }, campo: "id" },
  { metodo: "get", rota: (c) => `/api/pedidos/${c}`, campo: "id" },
  { metodo: "post", rota: (c) => `/api/pedidos/${c}/itens`, corpo: { codProduto: 1, quantidade: 1 }, campo: "id" },
  { metodo: "put", rota: (c) => `/api/pedidos/${c}/itens/1`, corpo: { quantidade: 1, precoUnitario: 1 }, campo: "id" },
  { metodo: "put", rota: (c) => `/api/pedidos/1/itens/${c}`, corpo: { quantidade: 1, precoUnitario: 1 }, campo: "codProduto" },
  { metodo: "delete", rota: (c) => `/api/pedidos/${c}/itens/1`, campo: "id" },
  { metodo: "delete", rota: (c) => `/api/pedidos/1/itens/${c}`, campo: "codProduto" },
];

for (const { metodo, rota, corpo, campo } of comCodigo) {
  test(`${metodo.toUpperCase()} ${rota("{codigo}")}: código que não é um número inteiro é recusado`, async ({ request }) => {
    for (const codigo of ["abc", "1.5", "99999999999"])
      await esperarRecusa(request, { metodo, rota: rota(codigo), corpo, status: 400, mensagem: `Valor inválido no campo ${campo}.` });
  });
}

for (const rota of ["/api/clientes", "/api/produtos", "/api/pedidos"]) {
  test(`GET ${rota}: página e tamanho fora do limite são recusados`, async ({ request }) => {
    const recusar = (parametros: string, mensagem: string) =>
      esperarRecusa(request, { metodo: "get", rota: `${rota}?${parametros}`, status: 400, mensagem });
    for (const page of ["0", "-1", "1000001"]) await recusar(`page=${page}`, "Página deve estar entre 1 e 1.000.000.");
    for (const pageSize of ["0", "-1", "101"]) await recusar(`pageSize=${pageSize}`, "Tamanho da página deve estar entre 1 e 100.");
    await recusar("page=abc", "Valor inválido no campo page.");
    await recusar("pageSize=abc", "Valor inválido no campo pageSize.");
    if (rota !== "/api/pedidos") await recusar(`busca=${"a".repeat(151)}`, "Busca deve ter até 150 caracteres.");
  });
}

test("endereço ou método que não existe responde no mesmo formato de erro", async ({ request }) => {
  await esperarRecusa(request, { metodo: "get", rota: "/api/nada", status: 404, mensagem: "Não encontrado" });
  await esperarRecusa(request, { metodo: "delete", rota: "/api/clientes", status: 405, mensagem: "Método não permitido" });
});
