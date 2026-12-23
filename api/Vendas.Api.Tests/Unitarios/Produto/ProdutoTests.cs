using Vendas.Api.Dtos;
using Vendas.Api.Errors;
using Vendas.Api.Models;
using Vendas.Api.Services;
using Vendas.Api.Tests.Unitarios;

namespace Vendas.Api.Tests.Unitarios;

public class ProdutoTests
{
    [Fact]
    public void PrecoComDuasCasas_AparaNomeEMantemEstoque()
    {
        var produto = Vendas.Api.Models.Produto.Criar("  Monitor  ", 1234.50m, 5);

        Assert.Equal("Monitor", produto.Nome);
        Assert.Equal(1234.50m, produto.Preco);
        Assert.Equal(5, produto.Estoque);
    }

    [Theory]
    [InlineData("10.005")]
    [InlineData("0.001")]
    public void PrecoComTresCasas_RecusaComValidacao(string preco)
    {
        var erro = Assert.Throws<DomainException>(() =>
            Vendas.Api.Models.Produto.Criar("Monitor", decimal.Parse(preco, System.Globalization.CultureInfo.InvariantCulture), 5));

        Assert.Equal(TipoErro.Validacao, erro.Tipo);
        Assert.Equal("Preço deve ter no máximo 2 casas decimais.", erro.Message);
    }

    [Fact]
    public void EstoqueInsuficiente_MontaMensagemComDisponivel()
    {
        var produto = new Vendas.Api.Models.Produto(7, "Monitor", 500m, 5);

        var erro = produto.EstoqueInsuficiente();

        Assert.Equal(TipoErro.Conflito, erro.Tipo);
        Assert.Equal("Estoque insuficiente para Monitor: disponível 5.", erro.Message);
        Assert.Equal("Estoque", erro.Campo);
        Assert.Equal("5", erro.Limite);
    }

    [Fact]
    public async Task Sucesso_GravaProdutoComEstoqueInicial()
    {
        var banco = new FakeBanco();
        var servico = new ProdutoService(new FakeProdutoRepository(banco));

        var resposta = await servico.CriarAsync(new CriarProdutoRequest("Teclado", 99.90m, 0), default);

        Assert.True(resposta.CodProduto > 0);
        Assert.Equal(0, resposta.Estoque);
        Assert.Equal(99.90m, banco.Produtos[resposta.CodProduto].Preco);
    }

    [Fact]
    public async Task PrecoComTresCasas_NaoGravaProduto()
    {
        var banco = new FakeBanco();
        var servico = new ProdutoService(new FakeProdutoRepository(banco));

        var erro = await Assert.ThrowsAsync<DomainException>(() =>
            servico.CriarAsync(new CriarProdutoRequest("Teclado", 1.005m, 3), default));

        Assert.Equal(TipoErro.Validacao, erro.Tipo);
        Assert.Empty(banco.Produtos);
    }
}
