using Vendas.Api.Models;

namespace Vendas.Api.Tests.Unitarios;

public class CnpjDigitosTests
{
    // Cobre os restos que mudam a conta: com 0 ou 1, o dígito é 0; a partir de 2, o dígito é 11 menos o resto.
    [Theory]
    [InlineData("11222017000100")]
    [InlineData("11222001000105")]
    [InlineData("11222003000196")]
    [InlineData("11222008000119")]
    public void RestoDoCalculo_DefineOsDigitos(string cnpj) => Assert.True(Cnpj.Validar(cnpj));

    [Fact]
    public void CaractereForaDeLetrasENumeros_EhRecusadoMesmoComDigitosQueConferem() =>
        Assert.False(Cnpj.Validar("1122233300:100"));
}
