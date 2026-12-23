using System.Net;
using System.Net.Http.Json;
using System.Text;
using Vendas.Api.Models;
using Xunit;

namespace Vendas.Api.Tests.Integracao;

[Collection("Banco Clientes")]
public class ErrosIntegracaoTests(BancoClientesFixture banco)
{
    private HttpClient Http => banco.Http;

    [Fact]
    public async Task ErroDeNegocio_RespondeProblemDetailsComStatusETitulo()
    {
        var cnpj = CnpjGerador.Proximo();
        await ApiHttp.CriarClienteAsync(Http, cnpj);

        var r = await Http.PostAsJsonAsync("/api/clientes",
            new Vendas.Api.Dtos.CriarClienteRequest(cnpj, "Dup", "dup@exemplo.com"), ApiHttp.Json);

        Assert.Equal(HttpStatusCode.Conflict, r.StatusCode);
        Assert.Equal("application/problem+json", r.Content.Headers.ContentType?.MediaType);
        var textos = await r.TextosAsync();
        Assert.Contains("CNPJ já cadastrado.", textos);
    }

    [Fact]
    public async Task ErroDeValidacao_RespondeComCampoEMensagem()
    {
        var r = await Http.PostAsJsonAsync("/api/produtos", new { nome = "X", preco = 0m, estoque = 1 }, ApiHttp.Json);

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Equal("application/problem+json", r.Content.Headers.ContentType?.MediaType);
        Assert.Contains(Limites.MensagemPreco, await r.TextosAsync());
    }

    [Fact]
    public async Task JsonMalformado_RecusaComBadRequest()
    {
        var conteudo = new StringContent("{\"nome\": ", Encoding.UTF8, "application/json");

        var r = await Http.PostAsync("/api/produtos", conteudo);

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
    }

    [Fact]
    public async Task RespostasTrazemCabecalhosDeSeguranca()
    {
        var r = await Http.GetAsync("/health");

        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        Assert.Equal("nosniff", r.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.Equal("DENY", r.Headers.GetValues("X-Frame-Options").Single());
    }
}
