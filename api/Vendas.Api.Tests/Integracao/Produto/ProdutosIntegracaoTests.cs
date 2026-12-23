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
        Assert.Equal($"/api/produtos/{produto.CodProduto}", r.Headers.Location?.AbsolutePath);
        Assert.Equal(produto, await (await Http.GetAsync(r.Headers.Location)).LerAsync<ProdutoResponse>());
    }

    [Theory]
    [InlineData("2147483000", HttpStatusCode.NotFound, "Produto não encontrado.")]
    [InlineData("abc", HttpStatusCode.BadRequest, "Valor inválido no campo id.")]
    public async Task VerProdutoComCodigoErrado_RecusaComMotivo(string id, HttpStatusCode status, string mensagem)
    {
        var r = await Http.GetAsync($"/api/produtos/{id}");

        Assert.Equal(status, r.StatusCode);
        Assert.Contains(mensagem, await r.TextosAsync());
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
    public async Task EstoqueAusente_RecusaComObrigatorio()
    {
        var r = await PostAsync(new { nome = "Sem estoque", preco = 10m });

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Equal("Estoque é obrigatório.", await r.PrimeiraMensagemDeErroAsync());
    }

    [Fact]
    public async Task EstoqueNulo_RecusaComObrigatorio()
    {
        var r = await PostAsync(new { nome = "Estoque nulo", preco = 10m, estoque = (int?)null });

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Equal("Estoque é obrigatório.", await r.PrimeiraMensagemDeErroAsync());
    }

    [Fact]
    public async Task EstoqueComoTexto_RecusaNoControlador()
    {
        var r = await PostAsync(new { nome = "Texto", preco = 10m, estoque = "5" });

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Equal("Valor inválido no campo estoque.", await r.PrimeiraMensagemDeErroAsync());
    }

    [Fact]
    public async Task PrecoComoTexto_RecusaNoControlador()
    {
        var r = await PostAsync(new { nome = "Texto", preco = "10.00", estoque = 1 });

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Equal("Valor inválido no campo preco.", await r.PrimeiraMensagemDeErroAsync());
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

        var lista = await (await Http.GetAsync("/api/produtos?busca=Listado")).LerAsync<PaginaResponse<ProdutoResponse>>();

        var item = Assert.Single(lista.Itens, p => p.CodProduto == criado.CodProduto);
        Assert.Equal(42.10m, item.Preco);
        Assert.Equal(7, item.Estoque);
    }

    [Fact]
    public async Task Busca_IgnoraAcentoECaixa()
    {
        var criado = await CriarProdutoAsync(Http, 10m, 1, nome: "Ação Máxima Prod");

        var lista = await BuscarAsync("ACAO MAXIMA prod");

        Assert.Contains(lista.Itens, p => p.CodProduto == criado.CodProduto);
    }

    [Fact]
    public async Task Busca_CuringaEhTextoLiteral()
    {
        var criado = await CriarProdutoAsync(Http, 10m, 1, nome: "Cabo_USB Literal");

        var lista = await BuscarAsync("_");

        Assert.Contains(lista.Itens, p => p.CodProduto == criado.CodProduto);
        Assert.All(lista.Itens, p => Assert.Contains('_', p.Nome));
    }

    [Fact]
    public async Task PaginaAlemDoFim_RespondeVazioComTotal()
    {
        await CriarProdutoAsync(Http, 10m, 1, nome: "Pagina Prod Alem");

        var lista = await BuscarAsync("", page: 100_000);

        Assert.Empty(lista.Itens);
        Assert.True(lista.Total >= 1);
    }

    [Fact]
    public async Task EntradaDeEstoque_SomaAQuantidade()
    {
        var criado = await CriarProdutoAsync(Http, 10m, 2, nome: "Entrada Soma");

        var r = await Http.PostAsJsonAsync($"/api/produtos/{criado.CodProduto}/estoque", new EntradaEstoqueRequest(3), Json);

        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        Assert.Equal(5, (await r.LerAsync<ProdutoResponse>()).Estoque);
    }

    [Fact]
    public async Task EntradaNoTeto_AceitaAteOMaximoEDepoisRecusa()
    {
        var criado = await CriarProdutoAsync(Http, 10m, Limites.EstoqueMaximo - 5, nome: "Entrada Teto");

        var noTeto = await Http.PostAsJsonAsync($"/api/produtos/{criado.CodProduto}/estoque", new EntradaEstoqueRequest(5), Json);
        var acima = await Http.PostAsJsonAsync($"/api/produtos/{criado.CodProduto}/estoque", new EntradaEstoqueRequest(1), Json);

        Assert.Equal(HttpStatusCode.OK, noTeto.StatusCode);
        Assert.Equal(Limites.EstoqueMaximo, (await noTeto.LerAsync<ProdutoResponse>()).Estoque);
        Assert.Equal(HttpStatusCode.Conflict, acima.StatusCode);
        Assert.Contains(Limites.MensagemEstoqueMaximo, await acima.TextosAsync());
    }

    [Fact]
    public async Task EntradaEmProdutoInexistente_RecusaComNaoEncontrado()
    {
        var r = await Http.PostAsJsonAsync("/api/produtos/2147483000/estoque", new EntradaEstoqueRequest(1), Json);

        Assert.Equal(HttpStatusCode.NotFound, r.StatusCode);
        Assert.Contains("Produto não encontrado.", await r.TextosAsync());
    }

    [Theory]
    [InlineData(0)]
    [InlineData(100_001)]
    public async Task EntradaComQuantidadeForaDaFaixa_RecusaComLimite(int quantidade)
    {
        var criado = await CriarProdutoAsync(Http, 10m, 1, nome: "Entrada Faixa");

        var r = await Http.PostAsJsonAsync($"/api/produtos/{criado.CodProduto}/estoque", new EntradaEstoqueRequest(quantidade), Json);

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Contains(Limites.MensagemQuantidade, await r.TextosAsync());
    }

    [Fact]
    public async Task EntradaSemQuantidade_RecusaComObrigatorio()
    {
        var criado = await CriarProdutoAsync(Http, 10m, 1, nome: "Entrada Vazia");

        var r = await Http.PostAsJsonAsync($"/api/produtos/{criado.CodProduto}/estoque", new { }, Json);

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Equal("Quantidade é obrigatória.", await r.PrimeiraMensagemDeErroAsync());
    }

    private async Task<PaginaResponse<ProdutoResponse>> BuscarAsync(string busca, int page = 1, int pageSize = 100) =>
        await (await Http.GetAsync($"/api/produtos?busca={Uri.EscapeDataString(busca)}&page={page}&pageSize={pageSize}"))
            .LerAsync<PaginaResponse<ProdutoResponse>>();
}
