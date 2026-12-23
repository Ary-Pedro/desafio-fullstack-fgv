import { expect, test } from "@playwright/test";
import { API, criarPedidoNovo, criarProdutoApi, esperarRecusa, incluirItemApi, sqlE2E, marcaNova } from "../../support";

// Resumo de vendas: POST gera e GET consulta. Usa um dia só deste teste, para as vendas dos outros não entrarem na conta.
const ROTA = "/api/relatorios/vendas-diarias";
const DIA = "2020-02-29";
const PERIODO = `dataInicio=${DIA}&dataFim=${DIA}`;

test("gera e consulta o resumo de cinco produtos, e gerar de novo não duplica", async ({ request }) => {
  const { codPedido } = await criarPedidoNovo(request);
  const grupo = marcaNova();
  const esperado = [];
  for (let i = 1; i <= 5; i++) {
    const { codProduto, nome } = await criarProdutoApi(request, `${grupo} Resumo ${i}`, i * 2.5, 10);
    expect((await incluirItemApi(request, codPedido, codProduto, i)).status()).toBe(201);
    esperado.push({ data: DIA, codProduto, nomeProduto: nome, quantidade: i, valor: i * i * 2.5 });
  }
  sqlE2E(`UPDATE Pedido SET DataPedido = '${DIA}T23:30:00-03:00' WHERE CodPedido = ${Number(codPedido)}`);

  for (let vez = 0; vez < 2; vez++) {
    const gerado = await request.post(`${API}${ROTA}?${PERIODO}`);
    expect(gerado.status(), await gerado.text()).toBe(200);
    expect(await gerado.json()).toEqual({ linhas: 5 });
    expect(await (await request.get(`${API}${ROTA}?${PERIODO}`)).json()).toEqual(esperado);
  }
});

test("período sem vendas gera zero linhas e consulta vazia", async ({ request }) => {
  const vazio = "dataInicio=01/01/2001&dataFim=05/01/2001";
  expect(await (await request.post(`${API}${ROTA}?${vazio}`)).json()).toEqual({ linhas: 0 });
  expect(await (await request.get(`${API}${ROTA}?${vazio}`)).json()).toEqual([]);
});

for (const metodo of ["post", "get"] as const) {
  test(`${metodo.toUpperCase()} ${ROTA}: recusa período ausente, inválido ou invertido`, async ({ request }) => {
    const DATA = "Data inválida. Use dd/mm/aaaa ou aaaa-mm-dd.";
    const recusas = [
      ["", "Informe dataFim."],
      [`dataFim=${DIA}`, "Informe dataInicio."],
      [`dataInicio=${DIA}`, "Informe dataFim."],
      [`dataInicio=ontem&dataFim=${DIA}`, DATA],
      [`dataInicio=${DIA}&dataFim=30/02/2020`, DATA],
      ["dataInicio=2020-03-02&dataFim=2020-03-01", "Data inicial maior que a data final."],
    ];
    for (const [parametros, mensagem] of recusas)
      await esperarRecusa(request, { metodo, rota: `${ROTA}?${parametros}`, status: 400, mensagem });
  });
}
