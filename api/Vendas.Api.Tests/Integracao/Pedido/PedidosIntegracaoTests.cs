using System.Globalization;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Vendas.Api.Dtos;
using Vendas.Api.Models;
using Xunit;
using static Vendas.Api.Tests.Integracao.ApiHttp;

namespace Vendas.Api.Tests.Integracao;

[Collection("Banco Pedidos")]
public class PedidosIntegracaoTests(BancoPedidosFixture banco)
{
    private HttpClient Http => banco.Http;

    private Task<HttpResponseMessage> PostPedidoAsync(string cnpj) =>
        Http.PostAsJsonAsync("/api/pedidos", new CriarPedidoRequest(cnpj), Json);

    private Task<HttpResponseMessage> ListarAsync(string query = "") => Http.GetAsync("/api/pedidos" + query);

    private async Task<PaginaResponse<PedidoResumoResponse>> ListarPaginaAsync(string query) =>
        await (await ListarAsync(query)).LerAsync<PaginaResponse<PedidoResumoResponse>>();

    [Fact]
    public async Task CnpjCadastrado_AbrePedidoComClienteEValorZero()
    {
        var cnpj = CnpjGerador.Proximo();
        await CriarClienteAsync(Http, cnpj, nome: "Cliente Abertura");

        var r = await PostPedidoAsync(cnpj);

        Assert.Equal(HttpStatusCode.Created, r.StatusCode);
        Assert.NotNull(r.Headers.Location);
        var pedido = await r.LerAsync<PedidoResponse>();
        Assert.Equal("Cliente Abertura", pedido.Cliente.Nome);
        Assert.Equal(0m, pedido.ValorTotal);
        Assert.Empty(pedido.Itens);
    }

    [Fact]
    public async Task CnpjAlfanumericoComOutraMascara_AbrePedido()
    {
        await CriarClienteAsync(Http, "12ABC34501DE35", nome: "Alfa Pedido");

        var r = await PostPedidoAsync("12abc.345/01de-35");

        Assert.Equal(HttpStatusCode.Created, r.StatusCode);
        Assert.Equal("12ABC34501DE35", (await r.LerAsync<PedidoResponse>()).Cliente.Cnpj);
    }

    [Fact]
    public async Task CnpjNaoCadastrado_RecusaComNaoEncontrado()
    {
        var r = await PostPedidoAsync(CnpjGerador.Proximo());

        Assert.Equal(HttpStatusCode.NotFound, r.StatusCode);
        Assert.Contains("Cliente não cadastrado para este CNPJ.", await r.TextosAsync());
    }

    [Fact]
    public async Task CnpjComDvErrado_RecusaComValidacao()
    {
        var r = await PostPedidoAsync("11222333000180");

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Contains("CNPJ inválido.", await r.TextosAsync());
    }

    [Fact]
    public async Task CnpjComDezenoveCaracteres_RecusaComLimite()
    {
        var r = await PostPedidoAsync("11.222.333/0001-810");

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Contains(Limites.MensagemCnpjTamanho, await r.TextosAsync());
    }

    [Fact]
    public async Task ObterPedidoCriado_RetornaDetalheComCliente()
    {
        var cnpj = CnpjGerador.Proximo();
        var cliente = await CriarClienteAsync(Http, cnpj, nome: "Detalhe Cliente");
        var criado = await CriarPedidoAsync(Http, cnpj);

        var r = await Http.GetAsync($"/api/pedidos/{criado.CodPedido}");

        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        var pedido = await r.LerAsync<PedidoResponse>();
        Assert.Equal(criado.CodPedido, pedido.CodPedido);
        Assert.Equal(cliente.CodCliente, pedido.Cliente.CodCliente);
        Assert.Equal(cnpj, pedido.Cliente.Cnpj);
    }

    [Fact]
    public async Task PedidoInexistente_RecusaComNaoEncontrado()
    {
        var r = await Http.GetAsync("/api/pedidos/2147483000");

        Assert.Equal(HttpStatusCode.NotFound, r.StatusCode);
        Assert.Contains("Pedido não encontrado.", await r.TextosAsync());
    }

    [Fact]
    public async Task SemFiltros_UsaPaginaUmComTamanhoVinte()
    {
        var pagina = await ListarPaginaAsync("");

        Assert.Equal(1, pagina.Page);
        Assert.Equal(20, pagina.PageSize);
        Assert.True(pagina.Total >= pagina.Itens.Count);
    }

    [Theory]
    [InlineData("?page=0", HttpStatusCode.BadRequest)]
    [InlineData("?pageSize=0", HttpStatusCode.BadRequest)]
    [InlineData("?pageSize=101", HttpStatusCode.BadRequest)]
    [InlineData("?page=1000001", HttpStatusCode.BadRequest)]
    [InlineData("?pageSize=100", HttpStatusCode.OK)]
    [InlineData("?page=1000000", HttpStatusCode.OK)]
    public async Task PaginacaoNasBordas_RespeitaLimites(string query, HttpStatusCode esperado)
    {
        var r = await ListarAsync(query);

        Assert.Equal(esperado, r.StatusCode);
    }

    [Fact]
    public async Task PaginaDeCemItens_DevolveTamanhoPedido()
    {
        var pagina = await ListarPaginaAsync("?pageSize=100");

        Assert.Equal(100, pagina.PageSize);
        Assert.True(pagina.Itens.Count <= 100);
    }

    [Fact]
    public async Task DataInicialMaiorQueFinal_RecusaComValidacao()
    {
        var r = await ListarAsync("?dataInicio=2030-06-10&dataFim=2030-06-01");

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Contains("Data inicial maior que a data final.", await r.TextosAsync());
    }

    [Theory]
    [InlineData("?dataInicio=31/02/2026")]
    [InlineData("?dataFim=12/23/2026")]
    [InlineData("?dataInicio=2026-1-5")]
    [InlineData("?dataFim=abc")]
    public async Task DataForaDosFormatosAceitos_RecusaComMensagem(string query)
    {
        var r = await ListarAsync(query);

        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Equal("Data inválida. Use dd/mm/aaaa ou aaaa-mm-dd.", await r.PrimeiraMensagemDeErroAsync());
    }

    [Theory]
    [InlineData("?dataInicio=01/06/2030&dataFim=10/06/2030")]
    [InlineData("?dataInicio=2030-06-01&dataFim=10/06/2030")]
    public async Task DataBrasileiraOuIso_EhAceita(string query)
    {
        var r = await ListarAsync(query);

        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
    }

    [Theory]
    [InlineData("?dataInicio=&dataFim=")]
    [InlineData("?dataInicio=2026-12-01&dataFim=2026-12-31")]
    public async Task DataVaziaOuEmAaaaMmDd_NaoRecusa(string query)
    {
        var r = await ListarAsync(query);

        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
    }

    [Fact]
    public async Task DocumentoOpenApi_MostraFiltrosComoData()
    {
        using var doc = JsonDocument.Parse(await (await Http.GetAsync("/openapi/v1.json")).Content.ReadAsStringAsync());
        var parametros = doc.RootElement.GetProperty("paths").GetProperty("/api/pedidos").GetProperty("get").GetProperty("parameters");

        foreach (var nome in new[] { "dataInicio", "dataFim" })
        {
            var parametro = parametros.EnumerateArray().Single(p => p.GetProperty("name").GetString() == nome);
            Assert.Equal("date", parametro.GetProperty("schema").GetProperty("format").GetString());
        }
    }

    [Fact]
    public async Task DocumentoOpenApi_RotasComCodigo_MostramOErroDeCodigoInvalido()
    {
        using var doc = JsonDocument.Parse(await (await Http.GetAsync("/openapi/v1.json")).Content.ReadAsStringAsync());
        var rotas = doc.RootElement.GetProperty("paths").EnumerateObject().Where(r => r.Name.Contains('{')).ToList();

        Assert.NotEmpty(rotas);
        foreach (var acao in rotas.SelectMany(r => r.Value.EnumerateObject()))
            Assert.True(acao.Value.GetProperty("responses").TryGetProperty("400", out _));
    }

    [Fact]
    public async Task FiltroPorCliente_EscondeOsPedidosDoOutroCliente()
    {
        var cnpjA = CnpjGerador.Proximo();
        var cnpjB = CnpjGerador.Proximo();
        var a = await CriarClienteAsync(Http, cnpjA, nome: "Filtro A");
        await CriarClienteAsync(Http, cnpjB, nome: "Filtro B");
        await CriarPedidoAsync(Http, cnpjA);
        await CriarPedidoAsync(Http, cnpjB);

        var pagina = await ListarPaginaAsync($"?codCliente={a.CodCliente}");

        Assert.Equal(1, pagina.Total);
        Assert.All(pagina.Itens, i => Assert.Equal(cnpjA, i.Cnpj));
        Assert.DoesNotContain(pagina.Itens, i => i.Cnpj == cnpjB);
    }

    [Fact]
    public async Task FiltroDeDia_UsaDiaDeSaoPauloNasDuasPontas()
    {
        // Pedidos gravados com horário exato: 23:30 de Brasília, 00:00 do dia seguinte
        // e 23:59 de Brasília escrito em UTC (02:59 UTC do dia seguinte).
        var cnpj = CnpjGerador.Proximo();
        var cliente = await CriarClienteAsync(Http, cnpj, nome: "Fuso Sao Paulo");
        var noFim = await CriarPedidoAsync(Http, cnpj);
        var noInicioSeguinte = await CriarPedidoAsync(Http, cnpj);
        var ultimoSegundo = await CriarPedidoAsync(Http, cnpj);

        await DatarAsync(noFim.CodPedido, "2031-03-10T23:30:00-03:00");
        await DatarAsync(noInicioSeguinte.CodPedido, "2031-03-11T00:00:00-03:00");
        await DatarAsync(ultimoSegundo.CodPedido, "2031-03-11T02:59:59+00:00");

        var filtro = $"?codCliente={cliente.CodCliente}";
        var dia10 = await ListarPaginaAsync($"{filtro}&dataInicio=2031-03-10&dataFim=2031-03-10");
        var dia11 = await ListarPaginaAsync($"{filtro}&dataInicio=2031-03-11&dataFim=2031-03-11");
        var dia09 = await ListarPaginaAsync($"{filtro}&dataInicio=2031-03-09&dataFim=2031-03-09");

        Assert.Equal(2, dia10.Total);
        Assert.Contains(dia10.Itens, i => i.CodPedido == noFim.CodPedido);
        Assert.Contains(dia10.Itens, i => i.CodPedido == ultimoSegundo.CodPedido);
        Assert.Equal(1, dia11.Total);
        Assert.Equal(noInicioSeguinte.CodPedido, dia11.Itens.Single().CodPedido);
        Assert.Equal(0, dia09.Total);
    }

    [Fact]
    public async Task FiltroSoComInicio_NaoLimitaOFim()
    {
        var cnpj = CnpjGerador.Proximo();
        var cliente = await CriarClienteAsync(Http, cnpj, nome: "So Inicio");
        var pedido = await CriarPedidoAsync(Http, cnpj);
        await DatarAsync(pedido.CodPedido, "2032-05-05T12:00:00-03:00");

        var pagina = await ListarPaginaAsync($"?codCliente={cliente.CodCliente}&dataInicio=2032-05-05");

        Assert.Equal(1, pagina.Total);
    }

    private Task DatarAsync(int codPedido, string dataIso) =>
        banco.ExecutarAsync("UPDATE Pedido SET DataPedido = @Data WHERE CodPedido = @Cod",
            new { Data = DateTimeOffset.Parse(dataIso, CultureInfo.InvariantCulture), Cod = codPedido });
}
