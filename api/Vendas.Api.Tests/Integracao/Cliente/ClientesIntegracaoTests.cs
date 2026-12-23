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
        Assert.Equal($"/api/clientes/{cliente.CodCliente}", r.Headers.Location?.AbsolutePath);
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
        var lista = await (await Http.GetAsync($"/api/clientes?busca={cnpj}")).LerAsync<PaginaResponse<ClienteResponse>>();
        Assert.Equal(1, lista.Itens.Count(c => c.Cnpj == cnpj));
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
    public async Task EmailSemPontoNoDominio_RecusaComValidacao()
    {
        var r = await PostAsync(new CriarClienteRequest(CnpjGerador.Proximo(), "Ana", "a@b"));

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Equal("E-mail inválido.", await r.PrimeiraMensagemDeErroAsync());
    }

    [Theory]
    [InlineData("a@b.com")]
    [InlineData("nome+tag@sub.dominio.com.br")]
    public async Task EmailComDominioComPonto_Aceita(string email)
    {
        var r = await PostAsync(new CriarClienteRequest(CnpjGerador.Proximo(), "Ana", email));

        Assert.Equal(HttpStatusCode.Created, r.StatusCode);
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

        var lista = await (await Http.GetAsync("/api/clientes?busca=Ordem")).LerAsync<PaginaResponse<ClienteResponse>>();

        var nomes = lista.Itens.Select(c => c.Nome).ToList();
        Assert.Equal(["Alfa Ordem", "Zeta Ordem"], nomes);
    }

    [Fact]
    public async Task Busca_IgnoraAcentoECaixa()
    {
        var criado = await CriarClienteAsync(Http, CnpjGerador.Proximo(), nome: "Ação Única Busca");

        var pagina = await BuscarAsync("ACAO UNICA busca");

        Assert.Contains(pagina.Itens, c => c.CodCliente == criado.CodCliente);
    }

    [Fact]
    public async Task Busca_PorcentoEhTextoLiteral()
    {
        var criado = await CriarClienteAsync(Http, CnpjGerador.Proximo(), nome: "Loja 50% Literal");

        var pagina = await BuscarAsync("%");

        Assert.Contains(pagina.Itens, c => c.CodCliente == criado.CodCliente);
        Assert.All(pagina.Itens, c => Assert.Contains('%', c.Nome));
    }

    [Fact]
    public async Task Busca_ColcheteEhTextoLiteral()
    {
        var criado = await CriarClienteAsync(Http, CnpjGerador.Proximo(), nome: "[Colchete] Literal");

        var pagina = await BuscarAsync("[");

        Assert.Contains(pagina.Itens, c => c.CodCliente == criado.CodCliente);
        Assert.All(pagina.Itens, c => Assert.Contains('[', c.Nome));
    }

    [Fact]
    public async Task Busca_CnpjComMascara_EncontraOCliente()
    {
        var cnpj = CnpjGerador.Proximo();
        var criado = await CriarClienteAsync(Http, cnpj, nome: "Busca Por Cnpj");

        var pagina = await BuscarAsync(Mascarar(cnpj));

        Assert.Contains(pagina.Itens, c => c.CodCliente == criado.CodCliente);
    }

    [Fact]
    public async Task Busca_SoPontuacao_NaoFiltraPorCnpj()
    {
        await CriarClienteAsync(Http, CnpjGerador.Proximo(), nome: "Sem Pontuacao");

        var pagina = await BuscarAsync("./-");

        Assert.Empty(pagina.Itens);
    }

    [Fact]
    public async Task PaginaAlemDoFim_RespondeVazioComTotal()
    {
        await CriarClienteAsync(Http, CnpjGerador.Proximo(), nome: "Pagina Alem");

        var pagina = await BuscarAsync("", page: 100_000);

        Assert.Empty(pagina.Itens);
        Assert.True(pagina.Total >= 1);
    }

    [Fact]
    public async Task ObterCliente_ExistenteDevolveDados()
    {
        var criado = await CriarClienteAsync(Http, CnpjGerador.Proximo(), nome: "Obter Um");

        var r = await Http.GetAsync($"/api/clientes/{criado.CodCliente}");

        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        Assert.Equal("Obter Um", (await r.LerAsync<ClienteResponse>()).Nome);
    }

    [Fact]
    public async Task ObterCliente_InexistenteRecusaComNaoEncontrado()
    {
        var r = await Http.GetAsync("/api/clientes/2147483000");

        Assert.Equal(HttpStatusCode.NotFound, r.StatusCode);
        Assert.Contains("Cliente não encontrado.", await r.TextosAsync());
    }

    [Theory]
    [InlineData("page=0", Limites.MensagemPagina)]
    [InlineData("pageSize=101", Limites.MensagemTamanhoPagina)]
    public async Task PaginacaoForaDosLimites_RecusaComMensagem(string query, string mensagem)
    {
        var r = await Http.GetAsync("/api/clientes?" + query);

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Contains(mensagem, await r.TextosAsync());
    }

    [Fact]
    public async Task BuscaComMaisDeCentoECinquentaCaracteres_RecusaComLimite()
    {
        var r = await Http.GetAsync("/api/clientes?busca=" + new string('a', Limites.BuscaTamanho + 1));

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Contains(Limites.MensagemBusca, await r.TextosAsync());
    }

    private async Task<PaginaResponse<ClienteResponse>> BuscarAsync(string busca, int page = 1, int pageSize = 100) =>
        await (await Http.GetAsync($"/api/clientes?busca={Uri.EscapeDataString(busca)}&page={page}&pageSize={pageSize}"))
            .LerAsync<PaginaResponse<ClienteResponse>>();

    // Repete a base de um CNPJ válido com máscara completa (formato 00.000.000/0000-00).
    private static string Mascarar(string c) =>
        $"{c[..2]}.{c[2..5]}.{c[5..8]}/{c[8..12]}-{c[12..]}";
}
