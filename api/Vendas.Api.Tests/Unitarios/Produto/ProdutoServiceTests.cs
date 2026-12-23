using Vendas.Api.Dtos;
using Vendas.Api.Errors;
using Vendas.Api.Models;
using Vendas.Api.Services;

namespace Vendas.Api.Tests.Unitarios;

public class ProdutoServiceTests
{
    [Fact]
    public async Task EntradaEmProdutoInexistente_RecusaComNaoEncontrado()
    {
        var servico = new ProdutoService(new FakeProdutoRepository(new FakeBanco()));

        var erro = await Assert.ThrowsAsync<DomainException>(() =>
            servico.EntradaEstoqueAsync(999, new EntradaEstoqueRequest(1), default));

        Assert.Equal(TipoErro.NaoEncontrado, erro.Tipo);
        Assert.Equal("Produto não encontrado.", erro.Message);
    }

    [Fact]
    public async Task EntradaQueSobeAoTeto_RecusaComConflitoSemMexerNoEstoque()
    {
        var banco = new FakeBanco();
        var repo = new FakeProdutoRepository(banco);
        var produto = await repo.InserirAsync(Produto.Criar("Teto", 10m, Limites.EstoqueMaximo), default);
        var servico = new ProdutoService(repo);

        var erro = await Assert.ThrowsAsync<DomainException>(() =>
            servico.EntradaEstoqueAsync(produto.CodProduto, new EntradaEstoqueRequest(1), default));

        Assert.Equal(TipoErro.Conflito, erro.Tipo);
        Assert.Equal("O estoque passaria do máximo de 1.000.000 unidades.", erro.Message);
        Assert.Equal(Limites.EstoqueMaximo, banco.Produtos[produto.CodProduto].Estoque);
    }

    [Fact]
    public async Task EntradaDentroDoTeto_SomaAoEstoque()
    {
        var repo = new FakeProdutoRepository(new FakeBanco());
        var produto = await repo.InserirAsync(Produto.Criar("Soma", 10m, 4), default);
        var servico = new ProdutoService(repo);

        var atualizado = await servico.EntradaEstoqueAsync(produto.CodProduto, new EntradaEstoqueRequest(6), default);

        Assert.Equal(10, atualizado.Estoque);
    }
}
