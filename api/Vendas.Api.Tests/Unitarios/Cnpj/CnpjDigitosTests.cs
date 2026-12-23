using Vendas.Api.Models;

namespace Vendas.Api.Tests.Unitarios;

public class CnpjDigitosTests
{
    // Dígitos calculados para os restos que decidem o resultado: 0 e 1 viram dígito 0; de 2 em diante vale 11 - resto.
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
