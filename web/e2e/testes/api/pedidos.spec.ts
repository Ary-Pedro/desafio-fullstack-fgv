import { expect, test } from "@playwright/test";
import {
  API,
  CNPJ_NAO_CADASTRADO,
  criarClienteApi,
  criarPedidoApi,
  criarPedidoNovo,
  criarProdutoApi,
  diaSP,
  esperarRecusa,
  incluirItemApi,
  mascararCnpj,
  type Pedido,
  marcaNova,
} from "../../support";

test.describe("POST /api/pedidos", () => {
  test("abre cinco pedidos, com o CNPJ com e sem máscara, todos vazios", async ({ request }) => {
    for (let i = 0; i < 5; i++) {
      const cliente = await criarClienteApi(request);
      const r = await request.post(`${API}/api/pedidos`, { data: { cnpj: i % 2 ? mascararCnpj(cliente.cnpj) : cliente.cnpj } });
      expect(r.status(), await r.text()).toBe(201);
      const pedido: Pedido = await r.json();
      expect(pedido).toMatchObject({ cliente, valorTotal: 0, itens: [] });
      expect(await (await request.get(r.headers().location)).json()).toEqual(pedido);
    }
  });

  const recusas: [string, unknown, number, string][] = [
    ["sem CNPJ", undefined, 400, "CNPJ é obrigatório."],
    ["CNPJ vazio", "", 400, "CNPJ é obrigatório."],
    ["CNPJ inválido", "11222333000180", 400, "CNPJ inválido."],
    ["CNPJ com 19 caracteres", "1".repeat(19), 400, "CNPJ deve ter até 18 caracteres."],
    ["CNPJ enviado como número", 11222333000181, 400, "Envie o CNPJ como texto, entre aspas."],
    ["CNPJ sem cadastro", CNPJ_NAO_CADASTRADO, 404, "Cliente não cadastrado para este CNPJ."],
  ];
  for (const [caso, cnpj, status, mensagem] of recusas)
    test(`recusa ${caso}`, async ({ request }) => {
      await esperarRecusa(request, { metodo: "post", rota: "/api/pedidos", corpo: { cnpj }, status, mensagem });
    });
});

test.describe("GET /api/pedidos", () => {
  test("lista os cinco pedidos do cliente, do mais novo ao mais antigo, por data e em páginas", async ({ request }) => {
    const cliente = await criarClienteApi(request);
    const codigos: number[] = [];
    for (let i = 0; i < 5; i++) codigos.unshift((await criarPedidoApi(request, cliente.cnpj)).codPedido);
    const listar = async (parametros: Record<string, string>) => {
      const pagina = await (await request.get(`${API}/api/pedidos`, { params: { codCliente: String(cliente.codCliente), ...parametros } })).json();
      return { codigos: pagina.itens.map((p: Pedido) => p.codPedido), total: pagina.total, primeiro: pagina.itens[0] };
    };

    const todos = await listar({});
    expect(todos).toMatchObject({ codigos, total: 5 });
    expect(todos.primeiro).toMatchObject({ nomeCliente: cliente.nome, cnpj: cliente.cnpj, valorTotal: 0 });
    expect(await listar({ page: "2", pageSize: "2" })).toMatchObject({ codigos: codigos.slice(2, 4), total: 5 });
    // As duas escritas de data valem.
    const [ano, mes, dia] = diaSP().split("-");
    for (const hoje of [diaSP(), `${dia}/${mes}/${ano}`]) expect(await listar({ dataInicio: hoje, dataFim: hoje })).toMatchObject({ codigos });
    expect(await listar({ dataInicio: diaSP(1) })).toMatchObject({ codigos: [], total: 0 });
    expect(await listar({ dataFim: diaSP(-1) })).toMatchObject({ codigos: [], total: 0 });
    expect(await listar({ codCliente: "999999" })).toMatchObject({ codigos: [], total: 0 });
  });

  const DATA = "Data inválida. Use dd/mm/aaaa ou aaaa-mm-dd.";
  const recusas: [string, string, string][] = [
    ["data inicial que não é data", "dataInicio=ontem", DATA],
    ["data final que não existe", "dataFim=31/02/2026", DATA],
    ["data no formato americano", "dataInicio=12/31/2026", DATA],
    ["data inicial depois da final", "dataInicio=2026-03-11&dataFim=2026-03-10", "Data inicial maior que a data final."],
    ["cliente que não é número", "codCliente=abc", "Valor inválido no campo codCliente."],
  ];
  for (const [caso, parametros, mensagem] of recusas)
    test(`recusa ${caso}`, async ({ request }) => {
      await esperarRecusa(request, { metodo: "get", rota: `/api/pedidos?${parametros}`, status: 400, mensagem });
    });
});

test("GET /api/pedidos/{id}: mostra os cinco itens em ordem de nome e recusa pedido que não existe", async ({ request }) => {
  const pedido = await criarPedidoNovo(request);
  const grupo = marcaNova();
  for (const [i, letra] of ["C", "A", "E", "B", "D"].entries()) {
    const produto = await criarProdutoApi(request, `${grupo} ${letra}`, 1.5, 10);
    expect((await incluirItemApi(request, pedido.codPedido, produto.codProduto, i + 1)).status()).toBe(201);
  }
  const lido: Pedido = await (await request.get(`${API}/api/pedidos/${pedido.codPedido}`)).json();
  expect(lido.itens.map((i) => [i.nomeProduto, i.quantidade, i.subtotal])).toEqual([
    [`${grupo} A`, 2, 3],
    [`${grupo} B`, 4, 6],
    [`${grupo} C`, 1, 1.5],
    [`${grupo} D`, 5, 7.5],
    [`${grupo} E`, 3, 4.5],
  ]);
  expect(lido.valorTotal).toBe(22.5);
  for (const codigo of [0, -1, 999999])
    await esperarRecusa(request, { metodo: "get", rota: `/api/pedidos/${codigo}`, status: 404, mensagem: "Pedido não encontrado." });
});
