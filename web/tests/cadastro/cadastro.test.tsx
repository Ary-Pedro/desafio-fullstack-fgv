import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { FormCliente } from "@/components/cadastro/FormCliente";
import { FormProduto } from "@/components/cadastro/FormProduto";
import { TelaNovoCliente } from "@/components/telas/TelaNovoCliente";
import { TelaNovoProduto } from "@/components/telas/TelaNovoProduto";
import { adiado, chamadas, cliente, corpoDa, mockFetch, problema, renderizar, resposta } from "../apoio";

const preencherCliente = async (usuario: ReturnType<typeof userEvent.setup>, cnpj: string) => {
  await usuario.type(screen.getByLabelText("CNPJ"), cnpj);
  await usuario.type(screen.getByLabelText("Nome"), "Ana Ltda");
  await usuario.type(screen.getByLabelText("E-mail"), "compras@ana.com.br");
};

describe("Cadastrar cliente", () => {
  it("cadastra com CNPJ válido, avisa o sucesso e limpa o formulário", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = mockFetch(() => resposta(cliente, 201));
    renderizar(<FormCliente />);

    await preencherCliente(usuario, "11222333000181");
    await usuario.click(screen.getByRole("button", { name: "Cadastrar cliente" }));

    expect(await screen.findByText("Cliente cadastrado.")).toBeInTheDocument();
    expect(corpoDa(chamadas(fetchFalso, "POST", "/api/clientes")[0])).toEqual({
      cnpj: "11.222.333/0001-81",
      nome: "Ana Ltda",
      email: "compras@ana.com.br",
    });
    expect(screen.getByLabelText("CNPJ")).toHaveValue("");
    expect(screen.getByLabelText("Nome")).toHaveValue("");
  });

  it("CNPJ alfanumérico é aceito e enviado com a máscara", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = mockFetch(() => resposta(cliente, 201));
    renderizar(<FormCliente />);

    await preencherCliente(usuario, "12abc34501de35");
    await usuario.click(screen.getByRole("button", { name: "Cadastrar cliente" }));

    await screen.findByText("Cliente cadastrado.");
    expect(corpoDa(chamadas(fetchFalso, "POST")[0]).cnpj).toBe("12.ABC.345/01DE-35");
  });

  it("CNPJ com dígito errado mostra o erro e não chama a API", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = mockFetch(() => resposta(cliente, 201));
    renderizar(<FormCliente />);

    await preencherCliente(usuario, "11222333000180");
    await usuario.click(screen.getByRole("button", { name: "Cadastrar cliente" }));

    expect(await screen.findByText("CNPJ inválido.")).toBeInTheDocument();
    expect(fetchFalso).not.toHaveBeenCalled();
  });

  it("nome e e-mail vazios mostram os erros de cada campo", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = mockFetch(() => resposta(cliente, 201));
    renderizar(<FormCliente />);

    await usuario.click(screen.getByRole("button", { name: "Cadastrar cliente" }));

    expect(await screen.findByText("Informe o nome.")).toBeInTheDocument();
    expect(screen.getByText("E-mail inválido.")).toBeInTheDocument();
    expect(screen.getByLabelText("Nome")).toHaveAttribute("aria-invalid", "true");
    expect(fetchFalso).not.toHaveBeenCalled();
  });

  it("CNPJ repetido (409) mostra o erro no campo CNPJ e não vira aviso", async () => {
    const usuario = userEvent.setup();
    mockFetch(() => problema(409, "CNPJ já cadastrado."));
    renderizar(<FormCliente />);

    await preencherCliente(usuario, "11222333000181");
    await usuario.click(screen.getByRole("button", { name: "Cadastrar cliente" }));

    expect(await screen.findByText("CNPJ já cadastrado.")).toBeInTheDocument();
    expect(screen.getByLabelText("CNPJ")).toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByText("Cliente cadastrado.")).not.toBeInTheDocument();
  });

  it("API fora do ar mostra aviso de erro e mantém o que foi digitado", async () => {
    const usuario = userEvent.setup();
    mockFetch(() => {
      throw new TypeError("Failed to fetch");
    });
    renderizar(<FormCliente />);

    await preencherCliente(usuario, "11222333000181");
    await usuario.click(screen.getByRole("button", { name: "Cadastrar cliente" }));

    expect(await screen.findByText("Não foi possível falar com a API.")).toBeInTheDocument();
    expect(screen.getByLabelText("Nome")).toHaveValue("Ana Ltda");
  });

  it("erro 500 da API aparece como aviso com a mensagem dela", async () => {
    const usuario = userEvent.setup();
    mockFetch(() => problema(500, "Banco indisponível."));
    renderizar(<FormCliente />);

    await preencherCliente(usuario, "11222333000181");
    await usuario.click(screen.getByRole("button", { name: "Cadastrar cliente" }));

    expect(await screen.findByText("Banco indisponível.")).toBeInTheDocument();
  });

  it("clique duplo envia o cadastro uma vez", async () => {
    const usuario = userEvent.setup();
    const espera = adiado();
    const fetchFalso = mockFetch(() => espera.promessa);
    renderizar(<FormCliente />);

    await preencherCliente(usuario, "11222333000181");
    const botao = screen.getByRole("button", { name: "Cadastrar cliente" });
    await usuario.dblClick(botao);
    await waitFor(() => expect(fetchFalso).toHaveBeenCalled());
    espera.resolver(resposta(cliente, 201));

    expect(await screen.findByText("Cliente cadastrado.")).toBeInTheDocument();
    expect(chamadas(fetchFalso, "POST")).toHaveLength(1);
  });
});

describe("Cadastrar produto", () => {
  const preencherProduto = async (usuario: ReturnType<typeof userEvent.setup>, preco: string, estoque: string) => {
    await usuario.type(screen.getByLabelText("Nome"), "Monitor");
    await usuario.type(screen.getByLabelText("Preço (R$)"), preco);
    await usuario.type(screen.getByLabelText("Estoque inicial"), estoque);
  };

  it("cadastra com preço em centavos digitados e estoque inicial", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = mockFetch(() => resposta({ codProduto: 10, nome: "Monitor", preco: 1250, estoque: 5 }, 201));
    renderizar(<FormProduto />);

    await preencherProduto(usuario, "125000", "5");
    await usuario.click(screen.getByRole("button", { name: "Cadastrar produto" }));

    expect(await screen.findByText("Produto cadastrado.")).toBeInTheDocument();
    expect(corpoDa(chamadas(fetchFalso, "POST", "/api/produtos")[0])).toEqual({ nome: "Monitor", preco: 1250, estoque: 5 });
    expect(screen.getByLabelText("Nome")).toHaveValue("");
  });

  it("a máscara do preço mostra vírgula nos centavos sem o usuário digitar", async () => {
    const usuario = userEvent.setup();
    renderizar(<FormProduto />);
    await usuario.type(screen.getByLabelText("Preço (R$)"), "1234");
    expect(screen.getByLabelText("Preço (R$)")).toHaveValue("12,34");
  });

  it("preço zero mostra o erro e não envia", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = mockFetch(() => resposta({}, 201));
    renderizar(<FormProduto />);

    await preencherProduto(usuario, "0", "5");
    await usuario.click(screen.getByRole("button", { name: "Cadastrar produto" }));

    expect(await screen.findByText("Preço deve estar entre 0,01 e 9.999.999,99.")).toBeInTheDocument();
    expect(fetchFalso).not.toHaveBeenCalled();
  });

  it("estoque inicial zero é aceito", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = mockFetch(() => resposta({}, 201));
    renderizar(<FormProduto />);

    await preencherProduto(usuario, "100", "0");
    await usuario.click(screen.getByRole("button", { name: "Cadastrar produto" }));

    await screen.findByText("Produto cadastrado.");
    expect(corpoDa(chamadas(fetchFalso, "POST")[0]).estoque).toBe(0);
  });

  it("estoque com decimal mostra o erro e não envia", async () => {
    const usuario = userEvent.setup();
    const fetchFalso = mockFetch(() => resposta({}, 201));
    renderizar(<FormProduto />);

    await preencherProduto(usuario, "100", "1,5");
    await usuario.click(screen.getByRole("button", { name: "Cadastrar produto" }));

    expect(await screen.findByText("Estoque deve ser um número inteiro.")).toBeInTheDocument();
    expect(fetchFalso).not.toHaveBeenCalled();
  });

  it("estoque acima de 1.000.000 mostra o erro", async () => {
    const usuario = userEvent.setup();
    renderizar(<FormProduto />);

    await preencherProduto(usuario, "100", "1000001");
    await usuario.click(screen.getByRole("button", { name: "Cadastrar produto" }));

    expect(await screen.findByText("Estoque deve estar entre 0 e 1.000.000.")).toBeInTheDocument();
  });

  it("digitar mais de 9 dígitos no preço trava no teto 9.999.999,99", async () => {
    const usuario = userEvent.setup();
    renderizar(<FormProduto />);
    await usuario.type(screen.getByLabelText("Preço (R$)"), "1234567890");
    expect(screen.getByLabelText("Preço (R$)")).toHaveValue("1.234.567,89");
    await usuario.clear(screen.getByLabelText("Preço (R$)"));
    await usuario.type(screen.getByLabelText("Preço (R$)"), "99999999999");
    expect(screen.getByLabelText("Preço (R$)")).toHaveValue("9.999.999,99");
  });

  it("erro da API aparece como aviso", async () => {
    const usuario = userEvent.setup();
    mockFetch(() => problema(400, "Nome já existe."));
    renderizar(<FormProduto />);

    await preencherProduto(usuario, "100", "1");
    await usuario.click(screen.getByRole("button", { name: "Cadastrar produto" }));

    expect(await screen.findByText("Nome já existe.")).toBeInTheDocument();
  });

  it("API fora do ar mostra aviso de erro", async () => {
    const usuario = userEvent.setup();
    mockFetch(() => {
      throw new TypeError("Failed to fetch");
    });
    renderizar(<FormProduto />);

    await preencherProduto(usuario, "100", "1");
    await usuario.click(screen.getByRole("button", { name: "Cadastrar produto" }));

    expect(await screen.findByText("Não foi possível falar com a API.")).toBeInTheDocument();
  });
});

describe("telas de cadastro", () => {
  it("tela de novo cliente mostra título, descrição e o formulário", () => {
    renderizar(<TelaNovoCliente />);
    expect(screen.getByRole("heading", { name: "Novo cliente" })).toBeInTheDocument();
    expect(screen.getByText(/não pode se repetir/)).toBeInTheDocument();
    expect(screen.getByLabelText("CNPJ")).toBeInTheDocument();
  });

  it("tela de novo produto mostra título e o formulário", () => {
    renderizar(<TelaNovoProduto />);
    expect(screen.getByRole("heading", { name: "Novo produto" })).toBeInTheDocument();
    expect(screen.getByLabelText("Estoque inicial")).toBeInTheDocument();
  });
});
