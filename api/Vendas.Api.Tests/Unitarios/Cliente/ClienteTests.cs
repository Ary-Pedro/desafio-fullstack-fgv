using Vendas.Api.Dtos;
using Vendas.Api.Errors;
using Vendas.Api.Models;
using Vendas.Api.Services;
using Vendas.Api.Tests.Unitarios;

namespace Vendas.Api.Tests.Unitarios;

public class ClienteTests
{
    [Fact]
    public void DadosValidos_NormalizaCnpjEAparaNomeEEmail()
    {
        var cliente = Vendas.Api.Models.Cliente.Criar(" 11.222.333/0001-81 ", "  Ana Souza  ", " ana@exemplo.com ");

        Assert.Equal("11222333000181", cliente.Cnpj);
        Assert.Equal("Ana Souza", cliente.Nome);
        Assert.Equal("ana@exemplo.com", cliente.Email);
        Assert.Equal(0, cliente.CodCliente);
    }

    [Fact]
    public void CnpjInvalido_RecusaComValidacao()
    {
        var erro = Assert.Throws<DomainException>(() =>
            Vendas.Api.Models.Cliente.Criar("11222333000180", "Ana", "ana@exemplo.com"));

        Assert.Equal(TipoErro.Validacao, erro.Tipo);
        Assert.Equal("CNPJ inválido.", erro.Message);
    }

    [Fact]
    public async Task Sucesso_GravaERetornaClienteComCodigo()
    {
        var banco = new FakeBanco();
        var servico = new ClienteService(new FakeClienteRepository(banco));

        var resposta = await servico.CriarAsync(new CriarClienteRequest("12.abc.345/01de-35", "Loja", "loja@exemplo.com"), default);

        Assert.True(resposta.CodCliente > 0);
        Assert.Equal("12ABC34501DE35", resposta.Cnpj);
        Assert.Single(banco.Clientes);
    }

    [Fact]
    public async Task CnpjRepetido_RecusaComConflitoEMantemSoOPrimeiro()
    {
        var banco = new FakeBanco();
        var servico = new ClienteService(new FakeClienteRepository(banco));
        await servico.CriarAsync(new CriarClienteRequest("11222333000181", "Primeira", "a@exemplo.com"), default);

        var erro = await Assert.ThrowsAsync<DomainException>(() =>
            servico.CriarAsync(new CriarClienteRequest("11.222.333/0001-81", "Segunda", "b@exemplo.com"), default));

        Assert.Equal(TipoErro.Conflito, erro.Tipo);
        Assert.Equal("CNPJ já cadastrado.", erro.Message);
        Assert.Single(banco.Clientes);
        Assert.Equal("Primeira", banco.Clientes.Values.Single().Nome);
    }

    [Fact]
    public async Task CnpjInvalido_NaoGravaNada()
    {
        var banco = new FakeBanco();
        var servico = new ClienteService(new FakeClienteRepository(banco));

        var erro = await Assert.ThrowsAsync<DomainException>(() =>
            servico.CriarAsync(new CriarClienteRequest("00000000000000", "Ana", "ana@exemplo.com"), default));

        Assert.Equal(TipoErro.Validacao, erro.Tipo);
        Assert.Empty(banco.Clientes);
    }
}
