using System.Net;
using System.Net.Http.Json;
using Vendas.Api.Dtos;
using Vendas.Api.Models;
using Xunit;
using static Vendas.Api.Tests.Integracao.ApiHttp;

namespace Vendas.Api.Tests.Integracao;

[Collection("Banco Produtos")]
public class ProdutosIntegracaoTests(BancoProdutosFixture banco)
{
    private HttpClient Http => banco.Http;

    private Task<HttpResponseMessage> PostAsync(object corpo) => Http.PostAsJsonAsync("/api/produtos", corpo, Json);

    [Fact]
    public async Task DadosValidos_CadastraComEstoqueInicial()
    {
        var r = await PostAsync(new { nome = "  Monitor 24  ", preco = 1234.50m, estoque = 5 });

        Assert.Equal(HttpStatusCode.Created, r.StatusCode);
        var produto = await r.LerAsync<ProdutoResponse>();
        Assert.Equal("Monitor 24", produto.Nome);
        Assert.Equal(1234.50m, produto.Preco);
        Assert.Equal(5, produto.Estoque);
    }

    [Theory]
    [InlineData("0.01", 0)]
    [InlineData("9999999.99", 1)]
    public async Task PrecoNasBordasEEstoqueZero_Aceita(string preco, int estoque)
    {
        var r = await PostAsync(new { nome = "Borda", preco = decimal.Parse(preco, System.Globalization.CultureInfo.InvariantCulture), estoque });

        Assert.Equal(HttpStatusCode.Created, r.StatusCode);
    }

    [Theory]
    [InlineData("0.00")]
    [InlineData("10000000")]
    public async Task PrecoForaDaFaixa_RecusaComLimite(string preco)
    {
        var r = await PostAsync(new { nome = "Fora", preco = decimal.Parse(preco, System.Globalization.CultureInfo.InvariantCulture), estoque = 1 });

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Contains(Limites.MensagemPreco, await r.TextosAsync());
    }

    [Fact]
    public async Task PrecoComTresCasas_RecusaComValidacao()
    {
        var r = await PostAsync(new { nome = "Tres casas", preco = 1.234m, estoque = 1 });

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Contains("Preço deve ter no máximo 2 casas decimais.", await r.TextosAsync());
    }

    [Theory]
    [InlineData(0)]
    [InlineData(1_000_000)]
    public async Task EstoqueNasBordas_Aceita(int estoque)
    {
        var r = await PostAsync(new { nome = $"Estoque {estoque}", preco = 10m, estoque });

        Assert.Equal(HttpStatusCode.Created, r.StatusCode);
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(1_000_001)]
    public async Task EstoqueForaDaFaixa_RecusaComLimite(int estoque)
    {
        var r = await PostAsync(new { nome = $"Estoque {estoque}", preco = 10m, estoque });

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Contains(Limites.MensagemEstoque, await r.TextosAsync());
    }

    [Fact]
    public async Task NomeVazio_RecusaComValidacao()
    {
        var r = await PostAsync(new { nome = "", preco = 10m, estoque = 1 });

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Contains("Nome é obrigatório.", await r.TextosAsync());
    }

    [Fact]
    public async Task Listar_TrazPrecoEEstoqueDosProdutos()
    {
        var criado = await CriarProdutoAsync(Http, 42.10m, 7, nome: "Listado");

        var lista = await (await Http.GetAsync("/api/produtos")).LerAsync<List<ProdutoResponse>>();

        var item = Assert.Single(lista, p => p.CodProduto == criado.CodProduto);
        Assert.Equal(42.10m, item.Preco);
        Assert.Equal(7, item.Estoque);
    }
}
