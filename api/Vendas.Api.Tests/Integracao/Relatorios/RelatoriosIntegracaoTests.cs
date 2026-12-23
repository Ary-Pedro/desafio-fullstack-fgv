using System.Net;
using System.Net.Http.Json;
using Vendas.Api.Dtos;
using Vendas.Api.Models;
using Xunit;
using static Vendas.Api.Tests.Integracao.ApiHttp;

namespace Vendas.Api.Tests.Integracao;

[Collection("Banco Relatorios")]
public class RelatoriosIntegracaoTests(BancoRelatoriosFixture banco)
{
    private HttpClient Http => banco.Http;

    // Cria uma venda e ajusta a data do pedido no banco, já que a API grava o horário atual.
    private async Task<ProdutoResponse> VendaEmAsync(DateTimeOffset quando, int quantidade, decimal preco, string nome)
    {
        var cnpj = CnpjGerador.Proximo();
        await CriarClienteAsync(Http, cnpj);
        var produto = await CriarProdutoAsync(Http, preco, 100, nome);
        var pedido = await CriarPedidoAsync(Http, cnpj);
        var item = await AdicionarItemAsync(Http, pedido.CodPedido, produto.CodProduto, quantidade);
        Assert.Equal(HttpStatusCode.Created, item.StatusCode);
        await banco.ExecutarAsync("UPDATE Pedido SET DataPedido = @Quando WHERE CodPedido = @Cod",
            new { Quando = quando, Cod = pedido.CodPedido });
        return produto;
    }

    private Task<HttpResponseMessage> GerarAsync(string inicio, string fim) =>
        Http.PostAsync($"/api/relatorios/vendas-diarias?dataInicio={inicio}&dataFim={fim}", null);

    private Task<HttpResponseMessage> ListarAsync(string inicio, string fim) =>
        Http.GetAsync($"/api/relatorios/vendas-diarias?dataInicio={inicio}&dataFim={fim}");

    [Fact]
    public async Task PedidoDas2330DeBrasilia_EntraNoProprioDia()
    {
        var produto = await VendaEmAsync(new DateTimeOffset(2031, 3, 10, 23, 30, 0, TimeSpan.FromHours(-3)), 2, 10m, "Noite Relatorio");

        var gerado = await GerarAsync("2031-03-10", "2031-03-10");
        var linhas = await (await ListarAsync("2031-03-10", "2031-03-10")).LerAsync<List<VendaDiariaResponse>>();
        var linha = Assert.Single(linhas, l => l.CodProduto == produto.CodProduto);

        Assert.Equal(HttpStatusCode.OK, gerado.StatusCode);
        Assert.Equal(new DateOnly(2031, 3, 10), linha.Data);
        Assert.Equal(2, linha.Quantidade);
        Assert.Equal(20m, linha.Valor);
        Assert.Equal("Noite Relatorio", linha.NomeProduto);
    }

    [Fact]
    public async Task DataSaiNoJsonNoFormatoDasOutrasRotas()
    {
        await VendaEmAsync(new DateTimeOffset(2031, 4, 2, 10, 0, 0, TimeSpan.FromHours(-3)), 1, 5m, "Formato Relatorio");
        await GerarAsync("2031-04-02", "2031-04-02");

        var corpo = await (await ListarAsync("2031-04-02", "2031-04-02")).Content.ReadAsStringAsync();

        Assert.Contains("\"data\":\"2031-04-02\"", corpo);
    }

    [Fact]
    public async Task RodarDuasVezes_DaMesmoResultadoSemDuplicar()
    {
        await VendaEmAsync(new DateTimeOffset(2032, 5, 2, 12, 0, 0, TimeSpan.FromHours(-3)), 3, 4m, "Duas Vezes");

        var primeira = await (await GerarAsync("2032-05-02", "2032-05-02")).LerAsync<ResumoVendasResponse>();
        var listaPrimeira = await (await ListarAsync("2032-05-02", "2032-05-02")).LerAsync<List<VendaDiariaResponse>>();
        var segunda = await (await GerarAsync("2032-05-02", "2032-05-02")).LerAsync<ResumoVendasResponse>();
        var listaSegunda = await (await ListarAsync("2032-05-02", "2032-05-02")).LerAsync<List<VendaDiariaResponse>>();

        Assert.Equal(primeira, segunda);
        Assert.Equal(listaPrimeira, listaSegunda);
    }

    [Fact]
    public async Task RefazerAposRemoverItem_ApagaALinhaAntiga()
    {
        var cnpj = CnpjGerador.Proximo();
        await CriarClienteAsync(Http, cnpj);
        var produto = await CriarProdutoAsync(Http, 7m, 10, "Removido Relatorio");
        var pedido = await CriarPedidoAsync(Http, cnpj);
        await AdicionarItemAsync(Http, pedido.CodPedido, produto.CodProduto, 1);
        await banco.ExecutarAsync("UPDATE Pedido SET DataPedido = @Quando WHERE CodPedido = @Cod",
            new { Quando = new DateTimeOffset(2033, 6, 3, 9, 0, 0, TimeSpan.FromHours(-3)), Cod = pedido.CodPedido });
        await GerarAsync("2033-06-03", "2033-06-03");

        await Http.DeleteAsync($"/api/pedidos/{pedido.CodPedido}/itens/{produto.CodProduto}");
        var gerado = await (await GerarAsync("2033-06-03", "2033-06-03")).LerAsync<ResumoVendasResponse>();
        var linhas = await (await ListarAsync("2033-06-03", "2033-06-03")).LerAsync<List<VendaDiariaResponse>>();

        Assert.Equal(0, gerado.Linhas);
        Assert.Empty(linhas);
    }

    [Fact]
    public async Task PeriodoSemVendas_DevolveZeroELista()
    {
        var gerado = await (await GerarAsync("1999-01-01", "1999-01-31")).LerAsync<ResumoVendasResponse>();
        var linhas = await (await ListarAsync("1999-01-01", "1999-01-31")).LerAsync<List<VendaDiariaResponse>>();

        Assert.Equal(0, gerado.Linhas);
        Assert.Empty(linhas);
    }

    [Fact]
    public async Task ListaOrdenadaPorDataEPorNome()
    {
        await VendaEmAsync(new DateTimeOffset(2034, 7, 5, 10, 0, 0, TimeSpan.FromHours(-3)), 1, 1m, "Zeta Ordem Rel");
        await VendaEmAsync(new DateTimeOffset(2034, 7, 5, 11, 0, 0, TimeSpan.FromHours(-3)), 1, 1m, "Alfa Ordem Rel");
        await GerarAsync("2034-07-05", "2034-07-05");

        var linhas = await (await ListarAsync("2034-07-05", "2034-07-05")).LerAsync<List<VendaDiariaResponse>>();

        var nomes = linhas.Select(l => l.NomeProduto).Where(n => n.EndsWith("Ordem Rel", StringComparison.Ordinal)).ToList();
        Assert.Equal(["Alfa Ordem Rel", "Zeta Ordem Rel"], nomes);
    }

    [Fact]
    public async Task InicioDepoisDoFim_RecusaNoGerarENoListar()
    {
        var gerar = await GerarAsync("2030-06-10", "2030-06-01");
        var listar = await ListarAsync("2030-06-10", "2030-06-01");

        Assert.Equal(HttpStatusCode.BadRequest, gerar.StatusCode);
        Assert.Contains("Data inicial maior que a data final.", await gerar.TextosAsync());
        Assert.Equal(HttpStatusCode.BadRequest, listar.StatusCode);
        Assert.Contains("Data inicial maior que a data final.", await listar.TextosAsync());
    }

    [Fact]
    public async Task DataEmFormatoErrado_RecusaComFormatoEsperado()
    {
        var r = await GerarAsync("12/23/2026", "2026-12-23");

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Contains("Data inválida. Use dd/mm/aaaa ou aaaa-mm-dd.", await r.TextosAsync());
    }

    [Fact]
    public async Task DatasEmFormatoBrasileiro_SaoAceitas()
    {
        var r = await ListarAsync("01/12/2026", "23/12/2026");

        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
    }

    [Fact]
    public async Task DataAusente_RecusaComObrigatoria()
    {
        var r = await Http.PostAsync("/api/relatorios/vendas-diarias?dataFim=2026-12-23", null);

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Equal("Informe dataInicio.", await r.PrimeiraMensagemDeErroAsync());
    }
}
