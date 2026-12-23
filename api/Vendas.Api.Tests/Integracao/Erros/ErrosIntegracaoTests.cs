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
        Assert.Equal("O corpo do pedido não é um JSON válido.", await r.PrimeiraMensagemDeErroAsync());
    }

    [Fact]
    public async Task CorpoVazio_RecusaComMensagemEmPortugues()
    {
        var r = await Http.PostAsync("/api/produtos", new StringContent("", Encoding.UTF8, "application/json"));

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Equal("Envie o corpo do pedido em JSON.", await r.PrimeiraMensagemDeErroAsync());
    }

    [Fact]
    public async Task CnpjComoNumero_PedeTextoEntreAspas()
    {
        var conteudo = new StringContent("{\"cnpj\": 11222333000181, \"nome\": \"Ana\", \"email\": \"ana@exemplo.com\"}", Encoding.UTF8, "application/json");

        var r = await Http.PostAsync("/api/clientes", conteudo);

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Equal("Envie o CNPJ como texto, entre aspas.", await r.PrimeiraMensagemDeErroAsync());
    }

    [Fact]
    public async Task TipoErradoNoCampo_NaoVazaDetalheInternoNemChaveRequest()
    {
        var conteudo = new StringContent("{\"nome\": \"X\", \"preco\": \"abc\", \"estoque\": 1}", Encoding.UTF8, "application/json");

        var r = await Http.PostAsync("/api/produtos", conteudo);

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        var corpo = await r.Content.ReadAsStringAsync();
        Assert.Equal("Valor inválido no campo preco.", await r.PrimeiraMensagemDeErroAsync());
        Assert.DoesNotContain("could not be converted", corpo);
        Assert.DoesNotContain("Vendas.Api", corpo);
        Assert.DoesNotContain("\"request\"", corpo);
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
