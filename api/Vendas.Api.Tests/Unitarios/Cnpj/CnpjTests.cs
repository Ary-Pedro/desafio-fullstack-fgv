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
    [InlineData("11222333000180")] // dígito verificador errado
    [InlineData("12ABC34501DE36")] // dígito verificador errado, em CNPJ com letras
    [InlineData("00000000000000")] // passa na conta dos dígitos, mas não é um CNPJ
    [InlineData("1122233300018")] // 13 caracteres
    [InlineData("112223330001811")] // 15 caracteres
    [InlineData("")]
    [InlineData("11.222.333/0001#81")] // caractere que não é letra nem número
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
