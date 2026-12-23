using System.Net;
using System.Net.Http.Json;
using System.Text;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Logging;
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
        Assert.Equal("O corpo da requisição não é um JSON válido.", await r.PrimeiraMensagemDeErroAsync());
    }

    [Fact]
    public async Task CorpoVazio_RecusaComMensagemEmPortugues()
    {
        var r = await Http.PostAsync("/api/produtos", new StringContent("", Encoding.UTF8, "application/json"));

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Equal("Envie o corpo da requisição em JSON.", await r.PrimeiraMensagemDeErroAsync());
    }

    [Theory]
    [InlineData("{", "O corpo da requisição não é um JSON válido.")]
    [InlineData("{\"cnpj\": \"1\",}", "O corpo da requisição não é um JSON válido.")]
    [InlineData("[]", "O corpo da requisição deve ser um objeto JSON.")]
    public async Task CorpoQueNaoSeLe_RecusaEmPortuguesSemNomeInterno(string corpo, string mensagem)
    {
        var r = await Http.PostAsync("/api/clientes", new StringContent(corpo, Encoding.UTF8, "application/json"));

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Equal(mensagem, await r.PrimeiraMensagemDeErroAsync());
        Assert.DoesNotContain("Vendas.Api", await r.Content.ReadAsStringAsync());
    }

    [Theory]
    [InlineData("/api/pedidos/abc", "id")]
    [InlineData("/api/pedidos/99999999999", "id")]
    [InlineData("/api/pedidos?page=abc", "page")]
    [InlineData("/api/pedidos?page=", "page")]
    public async Task ParametroInvalido_RecusaEmPortugues(string rota, string campo)
    {
        var r = await Http.GetAsync(rota);

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Equal($"Valor inválido no campo {campo}.", await r.PrimeiraMensagemDeErroAsync());
        Assert.Contains("Dados inválidos", await r.TextosAsync());
    }

    [Theory]
    [InlineData("GET", "/nada", HttpStatusCode.NotFound, "Não encontrado")]
    [InlineData("PATCH", "/api/clientes", HttpStatusCode.MethodNotAllowed, "Método não permitido")]
    public async Task RotaOuMetodoInexistente_RespondeProblemDetails(string metodo, string rota, HttpStatusCode status, string titulo)
    {
        var r = await Http.SendAsync(new HttpRequestMessage(new HttpMethod(metodo), rota));

        Assert.Equal(status, r.StatusCode);
        Assert.Equal("application/problem+json", r.Content.Headers.ContentType?.MediaType);
        Assert.Contains(titulo, await r.TextosAsync());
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

    [Theory]
    [InlineData("/health", HttpStatusCode.OK)]
    [InlineData("/api/pedidos/999999", HttpStatusCode.NotFound)]
    public async Task RespostasTrazemCabecalhosDeSeguranca(string rota, HttpStatusCode status)
    {
        var r = await Http.GetAsync(rota);

        Assert.Equal(status, r.StatusCode);
        Assert.Equal("nosniff", r.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.Equal("DENY", r.Headers.GetValues("X-Frame-Options").Single());
    }

    [Fact]
    public async Task LogRegistraOStatusQueFoiRespondido()
    {
        var log = new ColetorDeLog();
        await using var api = banco.Factory.WithWebHostBuilder(b => b.ConfigureLogging(l => l.AddProvider(log)));

        await api.CreateClient().GetAsync("/api/pedidos/999999");

        Assert.Contains(log.Mensagens, m => m.Contains("StatusCode: 404"));
        Assert.DoesNotContain(log.Mensagens, m => m.Contains("StatusCode: 200"));
    }
}
