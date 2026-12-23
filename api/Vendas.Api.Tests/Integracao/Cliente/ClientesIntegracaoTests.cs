using System.Net;
using System.Net.Http.Json;
using Vendas.Api.Dtos;
using Vendas.Api.Models;
using Xunit;
using static Vendas.Api.Tests.Integracao.ApiHttp;

namespace Vendas.Api.Tests.Integracao;

[Collection("Banco Clientes")]
public class ClientesIntegracaoTests(BancoClientesFixture banco)
{
    private HttpClient Http => banco.Http;

    private Task<HttpResponseMessage> PostAsync(object corpo) => Http.PostAsJsonAsync("/api/clientes", corpo, Json);

    [Fact]
    public async Task CnpjNumericoComMascara_CadastraComCnpjNormalizado()
    {
        var r = await PostAsync(new CriarClienteRequest("11.222.333/0001-81", "  Ana  ", " ana@exemplo.com "));

        Assert.Equal(HttpStatusCode.Created, r.StatusCode);
        var cliente = await r.LerAsync<ClienteResponse>();
        Assert.Equal("11222333000181", cliente.Cnpj);
        Assert.Equal("Ana", cliente.Nome);
        Assert.Equal("ana@exemplo.com", cliente.Email);
        Assert.True(cliente.CodCliente > 0);
    }

    [Fact]
    public async Task CnpjAlfanumericoComMascaraEmMinusculas_CadastraEmMaiusculas()
    {
        var r = await PostAsync(new CriarClienteRequest("12abc.345/01de-35", "Loja Alfa", "alfa@exemplo.com"));

        Assert.Equal(HttpStatusCode.Created, r.StatusCode);
        Assert.Equal("12ABC34501DE35", (await r.LerAsync<ClienteResponse>()).Cnpj);
    }

    [Fact]
    public async Task CnpjRepetidoComOutraMascara_RecusaComConflito()
    {
        var cnpj = CnpjGerador.Proximo();
        await CriarClienteAsync(Http, cnpj);

        var r = await PostAsync(new CriarClienteRequest(Mascarar(cnpj), "Outra", "outra@exemplo.com"));

        Assert.Equal(HttpStatusCode.Conflict, r.StatusCode);
        Assert.Contains("CNPJ já cadastrado.", await r.TextosAsync());
        var lista = await (await Http.GetAsync("/api/clientes")).LerAsync<List<ClienteResponse>>();
        Assert.Equal(1, lista.Count(c => c.Cnpj == cnpj));
    }

    [Fact]
    public async Task CnpjComDvErrado_RecusaComValidacao()
    {
        var r = await PostAsync(new CriarClienteRequest("11222333000180", "Ana", "ana@exemplo.com"));

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Contains("CNPJ inválido.", await r.TextosAsync());
    }

    [Fact]
    public async Task CnpjComTodosZeros_RecusaComValidacao()
    {
        var r = await PostAsync(new CriarClienteRequest("00000000000000", "Ana", "ana@exemplo.com"));

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Contains("CNPJ inválido.", await r.TextosAsync());
    }

    [Fact]
    public async Task CnpjComDezoitoCaracteresDeMascara_NaoEstouraOLimite()
    {
        // 18 caracteres com máscara é o máximo aceito pela entrada.
        var r = await PostAsync(new CriarClienteRequest(Mascarar(CnpjGerador.Proximo()), "Limite", "limite@exemplo.com"));

        Assert.Equal(HttpStatusCode.Created, r.StatusCode);
    }

    [Fact]
    public async Task CnpjComDezenoveCaracteres_RecusaComLimite()
    {
        var r = await PostAsync(new CriarClienteRequest("11.222.333/0001-810", "Ana", "ana@exemplo.com"));

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Contains(Limites.MensagemCnpjTamanho, await r.TextosAsync());
    }

    [Fact]
    public async Task NomeComCentoECinquentaCaracteres_Aceita()
    {
        var r = await PostAsync(new CriarClienteRequest(CnpjGerador.Proximo(), new string('N', Limites.NomeTamanho), "n@exemplo.com"));

        Assert.Equal(HttpStatusCode.Created, r.StatusCode);
    }

    [Fact]
    public async Task NomeComCentoECinquentaEUmCaracteres_RecusaComLimite()
    {
        var r = await PostAsync(new CriarClienteRequest(CnpjGerador.Proximo(), new string('N', Limites.NomeTamanho + 1), "n@exemplo.com"));

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Contains(Limites.MensagemNomeTamanho, await r.TextosAsync());
    }

    [Fact]
    public async Task NomeSoComEspacos_RecusaComValidacao()
    {
        var r = await PostAsync(new CriarClienteRequest(CnpjGerador.Proximo(), "   ", "vazio@exemplo.com"));

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Contains("Nome é obrigatório.", await r.TextosAsync());
    }

    [Fact]
    public async Task EmailInvalido_RecusaComValidacao()
    {
        var r = await PostAsync(new CriarClienteRequest(CnpjGerador.Proximo(), "Ana", "nao-e-email"));

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Contains("E-mail inválido.", await r.TextosAsync());
    }

    [Fact]
    public async Task EmailComMaisDeDuzentosECinquentaEQuatroCaracteres_RecusaComLimite()
    {
        var email = new string('a', 245) + "@exemplo.com";

        var r = await PostAsync(new CriarClienteRequest(CnpjGerador.Proximo(), "Ana", email));

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Contains(Limites.MensagemEmailTamanho, await r.TextosAsync());
    }

    [Fact]
    public async Task Listar_TrazClientesOrdenadosPorNome()
    {
        await CriarClienteAsync(Http, CnpjGerador.Proximo(), nome: "Zeta Ordem");
        await CriarClienteAsync(Http, CnpjGerador.Proximo(), nome: "Alfa Ordem");

        var lista = await (await Http.GetAsync("/api/clientes")).LerAsync<List<ClienteResponse>>();

        var nomes = lista.Select(c => c.Nome).Where(n => n.EndsWith("Ordem", StringComparison.Ordinal)).ToList();
        Assert.Equal(["Alfa Ordem", "Zeta Ordem"], nomes);
    }

    // Repete a base de um CNPJ válido com máscara completa (formato 00.000.000/0000-00).
    private static string Mascarar(string c) =>
        $"{c[..2]}.{c[2..5]}.{c[5..8]}/{c[8..12]}-{c[12..]}";
}
