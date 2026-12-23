using Vendas.Api.Errors;
using Vendas.Api.Models;

namespace Vendas.Api.Tests.Unitarios;

public class CnpjTests
{
    [Theory]
    [InlineData("11222333000181")]
    [InlineData("11.222.333/0001-81")]
    [InlineData(" 11 222 333 0001 81 ")]
    public void CnpjNumericoValido_Aceita(string entrada)
    {
        Assert.True(Vendas.Api.Models.Cnpj.Validar(entrada));
        Assert.Equal("11222333000181", Vendas.Api.Models.Cnpj.NormalizarOuErro(entrada));
    }

    [Theory]
    [InlineData("12ABC34501DE35")]
    [InlineData("12.ABC.345/01DE-35")]
    [InlineData("12abc34501de35")]
    public void CnpjAlfanumericoValido_AceitaESalvaEmMaiusculas(string entrada)
    {
        Assert.True(Vendas.Api.Models.Cnpj.Validar(entrada));
        Assert.Equal("12ABC34501DE35", Vendas.Api.Models.Cnpj.NormalizarOuErro(entrada));
    }

    [Theory]
    [InlineData("11222333000180")] // DV errado
    [InlineData("12ABC34501DE36")] // DV alfanumérico errado
    [InlineData("00000000000000")] // sequência igual: passa na conta dos DVs, mas é recusado
    [InlineData("1122233300018")] // 13 caracteres
    [InlineData("112223330001811")] // 15 caracteres
    [InlineData("")]
    [InlineData("11.222.333/0001#81")] // caractere fora de dígito e letra maiúscula
    [InlineData("1122233300018A")] // letra no dígito verificador
    public void CnpjInvalido_Recusa(string entrada)
    {
        Assert.False(Vendas.Api.Models.Cnpj.Validar(entrada));

        var erro = Assert.Throws<DomainException>(() => Vendas.Api.Models.Cnpj.NormalizarOuErro(entrada));
        Assert.Equal(TipoErro.Validacao, erro.Tipo);
        Assert.Equal("CNPJ inválido.", erro.Message);
    }

    [Fact]
    public void Normalizar_RemoveMascaraEEspacosSemValidar()
    {
        Assert.Equal("12ABC34501DE35", Vendas.Api.Models.Cnpj.Normalizar("12.abc.345/01de-35 "));
    }
}
