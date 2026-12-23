using System.Net;
using System.Net.Http.Json;
using Microsoft.Data.SqlClient;
using Vendas.Api.Dtos;
using Vendas.Api.Models;
using Xunit;
using static Vendas.Api.Tests.Integracao.ApiHttp;

namespace Vendas.Api.Tests.Integracao;

[Collection("Banco Itens")]
public class ItensIntegracaoTests(BancoItensFixture banco)
{
    private HttpClient Http => banco.Http;

    private async Task<(PedidoResponse Pedido, ProdutoResponse Produto)> PrepararAsync(decimal preco, int estoque, string nome = "Monitor")
    {
        var cnpj = CnpjGerador.Proximo();
        await CriarClienteAsync(Http, cnpj);
        var pedido = await CriarPedidoAsync(Http, cnpj);
        var produto = await CriarProdutoAsync(Http, preco, estoque, nome);
        return (pedido, produto);
    }

    [Fact]
    public async Task IncluirComEstoque_RetornaTotalEBaixaEstoque()
    {
        var (pedido, produto) = await PrepararAsync(500m, 5);

        var r = await AdicionarItemAsync(Http, pedido.CodPedido, produto.CodProduto, 2);

        Assert.Equal(HttpStatusCode.Created, r.StatusCode);
        var resposta = await r.LerAsync<PedidoResponse>();
        Assert.Equal(1000m, resposta.ValorTotal);
        var item = Assert.Single(resposta.Itens);
        Assert.Equal(2, item.Quantidade);
        Assert.Equal(1000m, item.Subtotal);
        Assert.Equal(3, (await ProdutoAsync(Http, produto.CodProduto)).Estoque);
    }

    [Fact]
    public async Task TotalEnviadoPeloCliente_EIgnorado()
    {
        var (pedido, produto) = await PrepararAsync(500m, 5);

        var r = await Http.PostAsJsonAsync($"/api/pedidos/{pedido.CodPedido}/itens",
            new { codProduto = produto.CodProduto, quantidade = 2, valorTotal = 1, subtotal = 1 }, Json);

        Assert.Equal(HttpStatusCode.Created, r.StatusCode);
        Assert.Equal(1000m, (await r.LerAsync<PedidoResponse>()).ValorTotal);
    }

    [Fact]
    public async Task IncluirAcimaDoEstoque_RecusaComConflitoSemMudarPedidoNemEstoque()
    {
        var (pedido, produto) = await PrepararAsync(500m, 5);

        var r = await AdicionarItemAsync(Http, pedido.CodPedido, produto.CodProduto, 6);

        Assert.Equal(HttpStatusCode.Conflict, r.StatusCode);
        Assert.Contains("Estoque insuficiente para Monitor: disponível 5.", await r.TextosAsync());
        var depois = await (await Http.GetAsync($"/api/pedidos/{pedido.CodPedido}")).LerAsync<PedidoResponse>();
        Assert.Empty(depois.Itens);
        Assert.Equal(0m, depois.ValorTotal);
        Assert.Equal(5, (await ProdutoAsync(Http, produto.CodProduto)).Estoque);
    }

    [Fact]
    public async Task QuantidadeIgualAoEstoque_ZeraEstoqueEDepoisRecusaOutroPedido()
    {
        var (pedido, produto) = await PrepararAsync(10m, 4, nome: "Zera");
        var cnpjOutro = CnpjGerador.Proximo();
        await CriarClienteAsync(Http, cnpjOutro);
        var outro = await CriarPedidoAsync(Http, cnpjOutro);

        var primeiro = await AdicionarItemAsync(Http, pedido.CodPedido, produto.CodProduto, 4);
        var segundo = await AdicionarItemAsync(Http, outro.CodPedido, produto.CodProduto, 1);

        Assert.Equal(HttpStatusCode.Created, primeiro.StatusCode);
        Assert.Equal(0, (await ProdutoAsync(Http, produto.CodProduto)).Estoque);
        Assert.Equal(HttpStatusCode.Conflict, segundo.StatusCode);
        Assert.Contains("Estoque insuficiente para Zera: disponível 0.", await segundo.TextosAsync());
    }

    [Fact]
    public async Task ProdutoJaNoPedido_RecusaSemBaixarEstoqueDeNovo()
    {
        var (pedido, produto) = await PrepararAsync(100m, 5, nome: "Repetido");
        await AdicionarItemAsync(Http, pedido.CodPedido, produto.CodProduto, 1);

        var r = await AdicionarItemAsync(Http, pedido.CodPedido, produto.CodProduto, 1);

        Assert.Equal(HttpStatusCode.Conflict, r.StatusCode);
        Assert.Contains("Produto já está no pedido. Altere a quantidade.", await r.TextosAsync());
        Assert.Equal(4, (await ProdutoAsync(Http, produto.CodProduto)).Estoque);
    }

    [Fact]
    public async Task ProdutoInexistente_RecusaComNaoEncontrado()
    {
        var (pedido, _) = await PrepararAsync(100m, 5);

        var r = await AdicionarItemAsync(Http, pedido.CodPedido, 2147483000, 1);

        Assert.Equal(HttpStatusCode.NotFound, r.StatusCode);
        Assert.Contains("Produto não encontrado.", await r.TextosAsync());
    }

    [Fact]
    public async Task PedidoInexistente_RecusaComNaoEncontrado()
    {
        var (_, produto) = await PrepararAsync(100m, 5);

        var r = await AdicionarItemAsync(Http, 2147483000, produto.CodProduto, 1);

        Assert.Equal(HttpStatusCode.NotFound, r.StatusCode);
        Assert.Contains("Pedido não encontrado.", await r.TextosAsync());
        Assert.Equal(5, (await ProdutoAsync(Http, produto.CodProduto)).Estoque);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(100_001)]
    public async Task QuantidadeForaDaFaixa_RecusaComLimite(int quantidade)
    {
        var (pedido, produto) = await PrepararAsync(1m, 100_000);

        var r = await AdicionarItemAsync(Http, pedido.CodPedido, produto.CodProduto, quantidade);

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Contains(Limites.MensagemQuantidade, await r.TextosAsync());
    }

    [Fact]
    public async Task QuantidadeNoLimiteDeCemMil_Aceita()
    {
        var (pedido, produto) = await PrepararAsync(1m, 100_000);

        var r = await AdicionarItemAsync(Http, pedido.CodPedido, produto.CodProduto, Limites.QuantidadeMaxima);

        Assert.Equal(HttpStatusCode.Created, r.StatusCode);
        Assert.Equal(100_000m, (await r.LerAsync<PedidoResponse>()).ValorTotal);
    }

    [Fact]
    public async Task CodigoDeProdutoZero_RecusaComValidacao()
    {
        var (pedido, _) = await PrepararAsync(100m, 5);

        var r = await AdicionarItemAsync(Http, pedido.CodPedido, 0, 1);

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Contains("Produto inválido.", await r.TextosAsync());
    }

    [Fact]
    public async Task AlterarQuantidadeDentroDoEstoque_AjustaEstoqueETotal()
    {
        var (pedido, produto) = await PrepararAsync(500m, 5, nome: "Ajuste");
        await AdicionarItemAsync(Http, pedido.CodPedido, produto.CodProduto, 2);

        var subiu = await AlterarItemAsync(Http, pedido.CodPedido, produto.CodProduto, 4, 500m);
        Assert.Equal(HttpStatusCode.OK, subiu.StatusCode);
        Assert.Equal(2000m, (await subiu.LerAsync<PedidoResponse>()).ValorTotal);
        Assert.Equal(1, (await ProdutoAsync(Http, produto.CodProduto)).Estoque);

        var desceu = await AlterarItemAsync(Http, pedido.CodPedido, produto.CodProduto, 1, 500m);
        Assert.Equal(500m, (await desceu.LerAsync<PedidoResponse>()).ValorTotal);
        Assert.Equal(4, (await ProdutoAsync(Http, produto.CodProduto)).Estoque);
    }

    [Fact]
    public async Task QuantidadeAcimaDoEstoque_RecusaComConflitoSemMudarItem()
    {
        var (pedido, produto) = await PrepararAsync(500m, 5, nome: "Acima");
        await AdicionarItemAsync(Http, pedido.CodPedido, produto.CodProduto, 2);

        var r = await AlterarItemAsync(Http, pedido.CodPedido, produto.CodProduto, 9, 500m);

        Assert.Equal(HttpStatusCode.Conflict, r.StatusCode);
        Assert.Contains("Estoque insuficiente para Acima: disponível 3.", await r.TextosAsync());
        var depois = await (await Http.GetAsync($"/api/pedidos/{pedido.CodPedido}")).LerAsync<PedidoResponse>();
        Assert.Equal(2, Assert.Single(depois.Itens).Quantidade);
        Assert.Equal(3, (await ProdutoAsync(Http, produto.CodProduto)).Estoque);
    }

    [Fact]
    public async Task MudarPreco_AtualizaTotal()
    {
        var (pedido, produto) = await PrepararAsync(500m, 5, nome: "Preco");
        await AdicionarItemAsync(Http, pedido.CodPedido, produto.CodProduto, 2);

        var r = await AlterarItemAsync(Http, pedido.CodPedido, produto.CodProduto, 2, 15.50m);

        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        Assert.Equal(31m, (await r.LerAsync<PedidoResponse>()).ValorTotal);
    }

    [Fact]
    public async Task PrecoComTresCasas_RecusaComValidacao()
    {
        var (pedido, produto) = await PrepararAsync(500m, 5, nome: "Tres");
        await AdicionarItemAsync(Http, pedido.CodPedido, produto.CodProduto, 1);

        var r = await AlterarItemAsync(Http, pedido.CodPedido, produto.CodProduto, 1, 1.234m);

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Contains("Preço deve ter no máximo 2 casas decimais.", await r.TextosAsync());
    }

    [Theory]
    [InlineData("0.01", HttpStatusCode.OK)]
    [InlineData("0", HttpStatusCode.BadRequest)]
    public async Task PrecoNaBorda_AceitaMinimoERecusaZero(string preco, HttpStatusCode esperado)
    {
        var (pedido, produto) = await PrepararAsync(500m, 5, nome: "Borda");
        await AdicionarItemAsync(Http, pedido.CodPedido, produto.CodProduto, 1);

        var r = await AlterarItemAsync(Http, pedido.CodPedido, produto.CodProduto, 1,
            decimal.Parse(preco, System.Globalization.CultureInfo.InvariantCulture));

        Assert.Equal(esperado, r.StatusCode);
    }

    [Fact]
    public async Task ItemForaDoPedido_RecusaComNaoEncontrado()
    {
        var (pedido, produto) = await PrepararAsync(500m, 5, nome: "Fora");

        var r = await AlterarItemAsync(Http, pedido.CodPedido, produto.CodProduto, 1, 500m);

        Assert.Equal(HttpStatusCode.NotFound, r.StatusCode);
        Assert.Contains("Item não encontrado no pedido.", await r.TextosAsync());
    }

    [Fact]
    public async Task RemoverItem_DevolveEstoqueERecalculaTotal()
    {
        var (pedido, produto) = await PrepararAsync(500m, 5, nome: "Remover");
        await AdicionarItemAsync(Http, pedido.CodPedido, produto.CodProduto, 2);

        var r = await Http.DeleteAsync($"/api/pedidos/{pedido.CodPedido}/itens/{produto.CodProduto}");

        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        var resposta = await r.LerAsync<PedidoResponse>();
        Assert.Equal(0m, resposta.ValorTotal);
        Assert.Empty(resposta.Itens);
        Assert.Equal(5, (await ProdutoAsync(Http, produto.CodProduto)).Estoque);
    }

    [Fact]
    public async Task RemoverDuasVezes_DevolveEstoqueUmaVez()
    {
        var (pedido, produto) = await PrepararAsync(500m, 5, nome: "Duas vezes");
        await AdicionarItemAsync(Http, pedido.CodPedido, produto.CodProduto, 2);
        await Http.DeleteAsync($"/api/pedidos/{pedido.CodPedido}/itens/{produto.CodProduto}");

        var r = await Http.DeleteAsync($"/api/pedidos/{pedido.CodPedido}/itens/{produto.CodProduto}");

        Assert.Equal(HttpStatusCode.NotFound, r.StatusCode);
        Assert.Contains("Item não encontrado no pedido.", await r.TextosAsync());
        Assert.Equal(5, (await ProdutoAsync(Http, produto.CodProduto)).Estoque);
    }

    [Fact]
    public async Task EstoqueDisputadoEmParalelo_SoAsUnidadesDisponiveisSaoVendidas()
    {
        var produto = await CriarProdutoAsync(Http, 10m, 3, nome: "Disputado");
        var pedidos = new List<PedidoResponse>();
        for (var i = 0; i < 10; i++)
        {
            var cnpj = CnpjGerador.Proximo();
            await CriarClienteAsync(Http, cnpj);
            pedidos.Add(await CriarPedidoAsync(Http, cnpj));
        }

        var respostas = await Task.WhenAll(pedidos.Select(p => AdicionarItemAsync(Http, p.CodPedido, produto.CodProduto, 1)));

        var status = respostas.Select(r => r.StatusCode).ToList();
        Assert.Equal(3, status.Count(s => s == HttpStatusCode.Created));
        Assert.Equal(7, status.Count(s => s == HttpStatusCode.Conflict));
        Assert.Equal(0, (await ProdutoAsync(Http, produto.CodProduto)).Estoque);
    }

    [Fact]
    public async Task DuasInclusoesEmParaleloNoMesmoPedido_TotalTemAsDuas()
    {
        var (pedido, _) = await PrepararAsync(100m, 5, nome: "Base paralela");
        var a = await CriarProdutoAsync(Http, 100m, 1, nome: "Paralelo A");
        var b = await CriarProdutoAsync(Http, 200m, 1, nome: "Paralelo B");

        var respostas = await Task.WhenAll(
            AdicionarItemAsync(Http, pedido.CodPedido, a.CodProduto, 1),
            AdicionarItemAsync(Http, pedido.CodPedido, b.CodProduto, 1));

        Assert.All(respostas, r => Assert.Equal(HttpStatusCode.Created, r.StatusCode));
        var final = await (await Http.GetAsync($"/api/pedidos/{pedido.CodPedido}")).LerAsync<PedidoResponse>();
        Assert.Equal(2, final.Itens.Count);
        Assert.Equal(300m, final.ValorTotal);
    }

    [Fact]
    public async Task InclusoesSimultaneasComPoucasConexoes_RespondemSemErro()
    {
        // São 5 inclusões ao mesmo tempo para apenas 2 conexões.
        // Se cada inclusão precisasse de duas, elas ficariam esperando umas pelas outras, e o teste falharia.
        var poucas = new SqlConnectionStringBuilder(banco.ConnectionString) { MaxPoolSize = 2, ConnectTimeout = 5 };
        await using var api = new VendasFactory(poucas.ConnectionString);
        using var http = api.CreateClient();
        var produto = await CriarProdutoAsync(Http, 10m, 5, nome: "Pool pequeno");
        var pedidos = new List<PedidoResponse>();
        for (var i = 0; i < 5; i++)
        {
            var cnpj = CnpjGerador.Proximo();
            await CriarClienteAsync(Http, cnpj);
            pedidos.Add(await CriarPedidoAsync(Http, cnpj));
        }

        var respostas = await Task.WhenAll(pedidos.Select(p => AdicionarItemAsync(http, p.CodPedido, produto.CodProduto, 1)));

        Assert.All(respostas, r => Assert.Equal(HttpStatusCode.Created, r.StatusCode));
        Assert.Equal(0, (await ProdutoAsync(Http, produto.CodProduto)).Estoque);
    }
}
