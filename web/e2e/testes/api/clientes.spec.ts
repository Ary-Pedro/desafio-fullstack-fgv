import { expect, test } from "@playwright/test";
import { API, cnpjComLetras, cnpjNovo, criarClienteApi, esperarRecusa, mascararCnpj, type Cliente, marcaNova } from "../../support";

test.describe("POST /api/clientes", () => {
  test("cadastra cinco clientes, cada um com o CNPJ escrito de um jeito", async ({ request }) => {
    const [numeros, mascara, letras, minusculas, comEspacos] = [cnpjNovo(), cnpjNovo(), cnpjComLetras(), cnpjComLetras(), cnpjNovo()];
    const envios = [
      { cnpj: numeros, gravado: numeros, nome: "Só números", email: "a@exemplo.com" },
      { cnpj: mascararCnpj(mascara), gravado: mascara, nome: "Com máscara", email: "b@exemplo.com.br" },
      { cnpj: mascararCnpj(letras), gravado: letras, nome: "Com letras", email: "c.d+e@exemplo.com" },
      { cnpj: minusculas.toLowerCase(), gravado: minusculas, nome: "N".repeat(150), email: "f@exemplo.com" },
      { cnpj: comEspacos, gravado: comEspacos, nome: "  Espaços nas pontas  ", email: ` ${"e".repeat(240)}@exemplo.com ` },
    ];
    for (const { cnpj, gravado, nome, email } of envios) {
      const r = await request.post(`${API}/api/clientes`, { data: { cnpj, nome, email } });
      expect(r.status(), await r.text()).toBe(201);
      const cliente: Cliente = await r.json();
      expect(cliente).toMatchObject({ cnpj: gravado, nome: nome.trim(), email: email.trim() });
      // O endereço devolvido no cadastro abre o próprio cliente.
      expect(await (await request.get(r.headers().location)).json()).toEqual(cliente);
    }
  });

  const valido = () => ({ cnpj: cnpjNovo(), nome: "Ana", email: "ana@exemplo.com" });
  const recusas: [string, object, string][] = [
    ["sem CNPJ", { cnpj: undefined }, "CNPJ é obrigatório."],
    ["CNPJ vazio", { cnpj: "" }, "CNPJ é obrigatório."],
    ["CNPJ com o dígito errado", { cnpj: "11222333000180" }, "CNPJ inválido."],
    ["CNPJ com um número só, repetido", { cnpj: "11111111111111" }, "CNPJ inválido."],
    ["CNPJ com 13 caracteres", { cnpj: "1122233300018" }, "CNPJ inválido."],
    ["CNPJ com símbolo", { cnpj: "11222333#00181" }, "CNPJ inválido."],
    ["CNPJ com 19 caracteres", { cnpj: "1".repeat(19) }, "CNPJ deve ter até 18 caracteres."],
    ["CNPJ enviado como número", { cnpj: 11222333000181 }, "Envie o CNPJ como texto, entre aspas."],
    ["sem nome", { nome: undefined }, "Nome é obrigatório."],
    ["nome só com espaços", { nome: "   " }, "Nome é obrigatório."],
    ["nome com 151 caracteres", { nome: "N".repeat(151) }, "Nome deve ter até 150 caracteres."],
    ["sem e-mail", { email: undefined }, "E-mail é obrigatório."],
    ["e-mail sem @", { email: "ana.exemplo.com" }, "E-mail inválido."],
    ["e-mail sem ponto depois do @", { email: "ana@exemplo" }, "E-mail inválido."],
    ["e-mail com 255 caracteres", { email: `${"e".repeat(243)}@exemplo.com` }, "E-mail deve ter até 254 caracteres."],
  ];
  for (const [caso, troca, mensagem] of recusas)
    test(`recusa ${caso}`, async ({ request }) => {
      await esperarRecusa(request, { metodo: "post", rota: "/api/clientes", corpo: { ...valido(), ...troca }, status: 400, mensagem });
    });

  test("recusa CNPJ já cadastrado, com ou sem máscara", async ({ request }) => {
    const { cnpj } = await criarClienteApi(request);
    for (const repetido of [cnpj, mascararCnpj(cnpj)])
      await esperarRecusa(request, { metodo: "post", rota: "/api/clientes", corpo: { ...valido(), cnpj: repetido }, status: 409, mensagem: "CNPJ já cadastrado." });
  });
});

test.describe("Consulta de clientes", () => {
  const grupo = `Óptica ${marcaNova()}`;
  let clientes: Cliente[];
  test.beforeAll(async ({ request }) => {
    clientes = [];
    for (const letra of ["C", "A", "E", "B", "D"]) clientes.push(await criarClienteApi(request, cnpjNovo(), `${grupo} ${letra}`));
    clientes.sort((a, b) => a.nome.localeCompare(b.nome));
  });

  test("GET /api/clientes: acha os cinco sem acento, em ordem de nome e em páginas", async ({ request }) => {
    const listar = async (parametros: Record<string, string>) => (await request.get(`${API}/api/clientes`, { params: parametros })).json();
    const busca = grupo.replace("Óptica", "OPTICA");
    expect(await listar({ busca })).toEqual({ itens: clientes, total: 5, page: 1, pageSize: 20 });
    expect(await listar({ busca, page: "2", pageSize: "2" })).toEqual({ itens: clientes.slice(2, 4), total: 5, page: 2, pageSize: 2 });
    expect(await listar({ busca, page: "9" })).toMatchObject({ itens: [], total: 5 });
    for (const cliente of clientes) {
      expect((await listar({ busca: cliente.cnpj })).itens).toEqual([cliente]);
      expect((await listar({ busca: mascararCnpj(cliente.cnpj) })).itens).toEqual([cliente]);
    }
    // % é procurado como texto, e não como "qualquer coisa".
    expect(await listar({ busca: `${grupo}%` })).toMatchObject({ itens: [], total: 0 });
  });

  test("GET /api/clientes/{id}: abre cada um dos cinco e recusa os que não existem", async ({ request }) => {
    for (const cliente of clientes)
      expect(await (await request.get(`${API}/api/clientes/${cliente.codCliente}`)).json()).toEqual(cliente);
    for (const codigo of [0, -1, 999999])
      await esperarRecusa(request, { metodo: "get", rota: `/api/clientes/${codigo}`, status: 404, mensagem: "Cliente não encontrado." });
  });
});
