using System.Net;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace Vendas.Api.Tests.Integracao;

// Sobe a API como em produção. Não usa banco, porque só confere a configuração.
public class AmbienteIntegracaoTests
{
    private static WebApplicationFactory<Program> EmProducao(string? origemDoFront) =>
        new WebApplicationFactory<Program>().WithWebHostBuilder(b =>
        {
            b.UseEnvironment("Production");
            if (origemDoFront is not null)
                b.UseSetting("Cors:Origem", origemDoFront);
        });

    [Theory]
    [InlineData("/swagger/index.html")]
    [InlineData("/openapi/v1.json")]
    public async Task EmProducao_SwaggerFicaDesligado(string rota)
    {
        await using var api = EmProducao("https://vendas.exemplo.com");
        using var http = api.CreateClient();

        Assert.Equal(HttpStatusCode.NotFound, (await http.GetAsync(rota)).StatusCode);
    }

    [Theory]
    [InlineData("https://vendas.exemplo.com", true)]
    [InlineData("http://localhost:3000", false)]
    public async Task EmProducao_SoOFrontConfiguradoPodeChamarAApi(string origem, bool aceita)
    {
        await using var api = EmProducao("https://vendas.exemplo.com");
        using var http = api.CreateClient();
        http.DefaultRequestHeaders.Add("Origin", origem);

        var resposta = await http.GetAsync("/health");

        Assert.Equal(aceita, resposta.Headers.Contains("Access-Control-Allow-Origin"));
    }

    [Fact]
    public async Task EmProducao_SemOEnderecoDoFront_NaoSobe()
    {
        await using var api = EmProducao(null);

        var erro = Assert.Throws<InvalidOperationException>(() => api.CreateClient());

        Assert.Equal("Cors:Origem não configurada.", erro.Message);
    }
}
