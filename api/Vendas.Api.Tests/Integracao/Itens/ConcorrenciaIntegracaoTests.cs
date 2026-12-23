using System.Net;
using Xunit;
using static Vendas.Api.Tests.Integracao.ApiHttp;

namespace Vendas.Api.Tests.Integracao;

[Collection("Banco Concorrencia")]
public class ConcorrenciaIntegracaoTests(BancoConcorrenciaFixture banco)
{
    private HttpClient Http => banco.Http;

    [Fact]
    public async Task PedidosComOsMesmosProdutos_AlteradosAoMesmoTempo_NaoSeTravam()
    {
        // Algumas hospedagens não permitem ligar esta opção do banco. O sistema precisa funcionar sem ela.
        await banco.ExecutarAsync("ALTER DATABASE CURRENT SET READ_COMMITTED_SNAPSHOT OFF WITH ROLLBACK IMMEDIATE");
        var monitor = await CriarProdutoAsync(Http, 10m, 1000, "Monitor");
        var teclado = await CriarProdutoAsync(Http, 10m, 1000, "Teclado");
        var pedidoA = await AbrirComItensAsync(monitor.CodProduto, teclado.CodProduto);
        var pedidoB = await AbrirComItensAsync(monitor.CodProduto, teclado.CodProduto);

        for (var quantidade = 2; quantidade <= 31; quantidade++)
        {
            var respostas = await Task.WhenAll(
                AlterarItemAsync(Http, pedidoA, monitor.CodProduto, quantidade, 10m),
                AlterarItemAsync(Http, pedidoB, teclado.CodProduto, quantidade, 10m));

            Assert.All(respostas, r => Assert.Equal(HttpStatusCode.OK, r.StatusCode));
        }

        // Cada produto tem 31 unidades em um pedido e 1 no outro.
        Assert.Equal(968, (await ProdutoAsync(Http, monitor.CodProduto)).Estoque);
        Assert.Equal(968, (await ProdutoAsync(Http, teclado.CodProduto)).Estoque);
    }

    private async Task<int> AbrirComItensAsync(params int[] produtos)
    {
        var cnpj = CnpjGerador.Proximo();
        await CriarClienteAsync(Http, cnpj);
        var pedido = await CriarPedidoAsync(Http, cnpj);
        foreach (var codProduto in produtos)
            (await AdicionarItemAsync(Http, pedido.CodPedido, codProduto, 1)).EnsureSuccessStatusCode();
        return pedido.CodPedido;
    }
}
