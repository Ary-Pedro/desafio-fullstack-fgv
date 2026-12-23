using Vendas.Api.Models;

namespace Vendas.Api.Tests.Unitarios;

public class EtlVendasOrdemTests
{
    private static ItemVenda Venda(int dia, int codProduto) =>
        new(new DateTimeOffset(2030, 6, dia, 12, 0, 0, TimeSpan.FromHours(-3)), codProduto, 1, 10m);

    [Fact]
    public void Resumo_SaiPorDataEDepoisPorProduto()
    {
        var linhas = EtlVendas.Agregar([Venda(2, 1), Venda(1, 2), Venda(2, 3), Venda(1, 1)]);

        Assert.Equal([(1, 1), (1, 2), (2, 1), (2, 3)], linhas.Select(l => (l.Data.Day, l.CodProduto)));
    }
}
