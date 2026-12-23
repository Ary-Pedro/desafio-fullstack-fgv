using System.Data.Common;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Vendas.Api.Data;
using Vendas.Api.Dtos;
using Vendas.Api.Errors;
using Vendas.Api.Models;
using Vendas.Api.Repositories;
using Xunit;

namespace Vendas.Api.Tests.Integracao;

// Repositórios Dapper contra o SQL Server de teste, sem passar pela API.
[Collection("Banco Repositorios")]
public class RepositoriosIntegracaoTests(BancoRepositoriosFixture banco)
{
    private SqlConnectionFactory Fabrica()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["ConnectionStrings:Vendas"] = banco.ConnectionString })
            .Build();
        return new SqlConnectionFactory(config);
    }

    [Fact]
    public async Task ClienteRepository_CnpjRepetidoNoBanco_LancaConflito()
    {
        var repo = new ClienteRepository(Fabrica());
        var cnpj = CnpjGerador.Proximo();
        await repo.InserirAsync(Cliente.Criar(cnpj, "Primeiro", "p@exemplo.com"), default);

        var erro = await Assert.ThrowsAsync<DomainException>(() =>
            repo.InserirAsync(Cliente.Criar(cnpj, "Segundo", "s@exemplo.com"), default));

        Assert.Equal(TipoErro.Conflito, erro.Tipo);
        Assert.Equal("CNPJ já cadastrado.", erro.Message);
    }

    [Fact]
    public async Task ClienteRepository_GravaCnpjAlfanumericoEmCharCatorze()
    {
        var repo = new ClienteRepository(Fabrica());

        var criado = await repo.InserirAsync(Cliente.Criar("12abc34501de35", "Alfa", "a@exemplo.com"), default);

        Assert.Equal("12ABC34501DE35", criado.Cnpj);
        var tamanho = await banco.ConsultarAsync<int>(
            "SELECT DATALENGTH(CNPJ) FROM Cliente WHERE CodCliente = @Cod", new { Cod = criado.CodCliente });
        Assert.Equal(14, tamanho);
    }

    [Fact]
    public async Task ProdutoRepository_InserirEListar()
    {
        var repo = new ProdutoRepository(Fabrica());

        var criado = await repo.InserirAsync(Produto.Criar("Repo Produto", 19.99m, 8), default);

        var lista = await repo.ListarAsync(criado.Nome, 1, 100, default);
        var item = Assert.Single(lista.Itens, p => p.CodProduto == criado.CodProduto);
        Assert.Equal(19.99m, item.Preco);
        Assert.Equal(8, item.Estoque);
    }

    [Fact]
    public async Task PedidoRepository_CnpjSemCliente_DevolveNulo()
    {
        var repo = new PedidoRepository(Fabrica());
        await using var conexao = await Fabrica().OpenAsync(default);
        await using var tx = await conexao.BeginTransactionAsync(default);

        Assert.Null(await repo.InserirPorCnpjAsync(tx, CnpjGerador.Proximo(), default));
        Assert.Null(await repo.ObterAsync(2147483000, default));
    }

    [Fact]
    public async Task PedidoRepository_PaginaContaTotalEmTodasAsPaginas()
    {
        var clientes = new ClienteRepository(Fabrica());
        var pedidos = new PedidoRepository(Fabrica());
        var cnpj = CnpjGerador.Proximo();
        var cliente = await clientes.InserirAsync(Cliente.Criar(cnpj, "Paginado", "pg@exemplo.com"), default);
        await using (var conexao = await Fabrica().OpenAsync(default))
        await using (var tx = await conexao.BeginTransactionAsync(default))
        {
            for (var i = 0; i < 3; i++)
                await pedidos.InserirPorCnpjAsync(tx, cnpj, default);
            await tx.CommitAsync();
        }

        var pagina1 = await pedidos.ListarAsync(null, null, cliente.CodCliente, 1, 2, default);
        var pagina2 = await pedidos.ListarAsync(null, null, cliente.CodCliente, 2, 2, default);

        Assert.Equal(3, pagina1.Total);
        Assert.Equal(2, pagina1.Itens.Count);
        Assert.Single(pagina2.Itens);
        Assert.Equal(3, pagina2.Total);
        Assert.DoesNotContain(pagina1.Itens, i => pagina2.Itens.Any(j => j.CodPedido == i.CodPedido));
    }

    [Fact]
    public async Task ItemPedidoRepository_AjusteDeEstoqueSoPassaComSaldoSuficiente()
    {
        var produtos = new ProdutoRepository(Fabrica());
        var produto = await produtos.InserirAsync(Produto.Criar("Saldo", 5m, 4), default);
        var repo = new ItemPedidoRepository();
        await using var conexao = await Fabrica().OpenAsync(default);
        await using var tx = await conexao.BeginTransactionAsync(default);

        var acima = await repo.AjustarEstoqueAsync(tx, produto.CodProduto, 5, default);
        var igual = await repo.AjustarEstoqueAsync(tx, produto.CodProduto, 4, default);
        var devolucao = await repo.AjustarEstoqueAsync(tx, produto.CodProduto, -2, default);
        await tx.RollbackAsync(default);

        Assert.False(acima);
        Assert.True(igual);
        Assert.True(devolucao);
        var estoque = await banco.ConsultarAsync<int>("SELECT Estoque FROM Produto WHERE CodProduto = @Cod", new { Cod = produto.CodProduto });
        Assert.Equal(4, estoque);
    }

    [Fact]
    public async Task ItemPedidoRepository_CarregarPedidoInexistente_DevolveNulo()
    {
        var repo = new ItemPedidoRepository();
        await using var conexao = await Fabrica().OpenAsync(default);
        await using var tx = await conexao.BeginTransactionAsync(default);

        var pedido = await repo.CarregarTravadoAsync(tx, 2147483000, default);

        Assert.Null(pedido);
    }

    [Fact]
    public async Task BancoInacessivel_LancaErroNaAberturaSemDeixarConexaoAberta()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:Vendas"] = "Server=(localdb)\\VendasTeste_Inexistente;Database=VendasTeste_Nada;Integrated Security=true;TrustServerCertificate=true;Connect Timeout=5",
            }).Build();
        var fabrica = new SqlConnectionFactory(config);

        await Assert.ThrowsAnyAsync<Exception>(() => fabrica.OpenAsync(default));
    }
}
