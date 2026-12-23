using Vendas.Api.Repositories;

namespace Vendas.Api.Tests.Unitarios;

public class BuscaTests
{
    [Theory]
    [InlineData("100%", @"%100\%%")]
    [InlineData("a_b", @"%a\_b%")]
    [InlineData("[x]", @"%\[x]%")]
    [InlineData(@"c\d", @"%c\\d%")]
    public void Padrao_EscapaCuringasParaTextoLiteral(string termo, string esperado) =>
        Assert.Equal(esperado, Busca.Padrao(termo));

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Termo_VazioNaoFiltra(string? busca) =>
        Assert.Null(Busca.Termo(busca));

    [Fact]
    public void Termo_AparaEspacosNasPontas() =>
        Assert.Equal("Ana Maria", Busca.Termo("  Ana Maria "));
}
