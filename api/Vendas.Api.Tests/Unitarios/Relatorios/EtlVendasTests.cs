using Vendas.Api.Models;

namespace Vendas.Api.Tests.Unitarios;

public class EtlVendasTests
{
    private static readonly TimeSpan Brasilia = TimeSpan.FromHours(-3);

    [Fact]
    public void SomaQuantidadeEValorDoMesmoProdutoNoMesmoDia()
    {
        var itens = new[]
        {
            new ItemVenda(new DateTimeOffset(2030, 6, 1, 9, 0, 0, Brasilia), 1, 2, 10m),
            new ItemVenda(new DateTimeOffset(2030, 6, 1, 15, 0, 0, Brasilia), 1, 3, 10m),
        };

        var linha = Assert.Single(EtlVendas.Agregar(itens));

        Assert.Equal(new VendaDiaria(new DateOnly(2030, 6, 1), 1, 5, 50m), linha);
    }

    [Fact]
    public void ValorUsaOPrecoDeCadaItem()
    {
        var itens = new[]
        {
            new ItemVenda(new DateTimeOffset(2030, 6, 1, 9, 0, 0, Brasilia), 1, 2, 10m),
            new ItemVenda(new DateTimeOffset(2030, 6, 1, 10, 0, 0, Brasilia), 1, 1, 7.5m),
        };

        var linha = Assert.Single(EtlVendas.Agregar(itens));

        Assert.Equal(27.5m, linha.Valor);
    }

    [Fact]
    public void PedidoDas2330DeBrasiliaFicaNoProprioDia()
    {
        // 02:30 UTC do dia 2 é 23:30 do dia 1 em Brasília.
        var item = new ItemVenda(new DateTimeOffset(2030, 6, 2, 2, 30, 0, TimeSpan.Zero), 1, 1, 5m);

        var linha = Assert.Single(EtlVendas.Agregar([item]));

        Assert.Equal(new DateOnly(2030, 6, 1), linha.Data);
    }

    [Fact]
    public void ProdutosDiferentesNoMesmoDiaViramLinhasSeparadas()
    {
        var instante = new DateTimeOffset(2030, 6, 1, 12, 0, 0, Brasilia);
        var itens = new[] { new ItemVenda(instante, 1, 1, 5m), new ItemVenda(instante, 2, 1, 5m) };

        var linhas = EtlVendas.Agregar(itens);

        Assert.Equal(2, linhas.Count);
    }

    [Fact]
    public void SemItens_DevolveListaVazia() =>
        Assert.Empty(EtlVendas.Agregar([]));
}
