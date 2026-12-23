using Vendas.Api.Dtos;
using Vendas.Api.Errors;
using Vendas.Api.Models;
using Vendas.Api.Repositories;
using Vendas.Api.Services;
using Vendas.Api.Tests.Unitarios;

namespace Vendas.Api.Tests.Unitarios;

public class ItemPedidoServiceTests
{
    private const int CodPedido = 10;

    private sealed record Cenario(FakeBanco Banco, FakeConexaoFabrica Fabrica, ItemPedidoService Servico);

    private static Cenario Montar(int estoqueMonitor = 5, int estoqueTeclado = 0,
        Func<FakeBanco, IItemPedidoRepository>? criarRepositorio = null)
    {
        var banco = new FakeBanco();
        banco.Clientes[1] = new(1, "11222333000181", "Ana", "ana@exemplo.com", FakeBanco.Agora);
        banco.Produtos[1] = new Produto(1, "Monitor", 500m, estoqueMonitor);
        banco.Produtos[2] = new Produto(2, "Teclado", 100m, estoqueTeclado);
        banco.Pedidos[CodPedido] = new FakeBanco.PedidoFake(CodPedido, 1, FakeBanco.Agora, 0);

        var fabrica = new FakeConexaoFabrica(banco);
        var itens = criarRepositorio?.Invoke(banco) ?? new FakeItemPedidoRepository(banco);
        var servico = new ItemPedidoService(fabrica, new FakePedidoRepository(banco), itens);
        return new Cenario(banco, fabrica, servico);
    }

    private static void ColocarItem(FakeBanco banco, int codProduto, int quantidade, decimal preco) =>
        banco.Itens.Add(new ItemPedido { CodPedido = CodPedido, CodProduto = codProduto, Quantidade = quantidade, PrecoUnitario = preco });

    [Fact]
    public async Task IncluirItem_BaixaEstoqueGravaTotalEConfirma()
    {
        var c = Montar();

        var resposta = await c.Servico.AdicionarAsync(CodPedido, new AdicionarItemRequest(1, 2), default);

        Assert.Equal(1000m, resposta.ValorTotal);
        Assert.Equal(1000m, c.Banco.Pedidos[CodPedido].ValorTotal);
        Assert.Equal(3, c.Banco.Produtos[1].Estoque);
        Assert.Equal(1, c.Banco.Commits);
        Assert.Equal(0, c.Banco.Rollbacks);
    }

    [Fact]
    public async Task IncluirQuantidadeIgualAoEstoque_ZeraEstoque()
    {
        var c = Montar(estoqueMonitor: 5);

        await c.Servico.AdicionarAsync(CodPedido, new AdicionarItemRequest(1, 5), default);

        Assert.Equal(0, c.Banco.Produtos[1].Estoque);
    }

    [Fact]
    public async Task IncluirAcimaDoEstoque_RecusaComConflitoEDesfazTransacao()
    {
        var c = Montar(estoqueMonitor: 5);

        var erro = await Assert.ThrowsAsync<DomainException>(() =>
            c.Servico.AdicionarAsync(CodPedido, new AdicionarItemRequest(1, 6), default));

        Assert.Equal(TipoErro.Conflito, erro.Tipo);
        Assert.Equal("Estoque insuficiente para Monitor: disponível 5.", erro.Message);
        Assert.Equal(5, c.Banco.Produtos[1].Estoque);
        Assert.Empty(c.Banco.Itens);
        Assert.Equal(0, c.Banco.Commits);
        Assert.Equal(1, c.Banco.Rollbacks);
    }

    [Fact]
    public async Task ProdutoSemEstoque_RecusaComConflito()
    {
        var c = Montar(estoqueTeclado: 0);

        var erro = await Assert.ThrowsAsync<DomainException>(() =>
            c.Servico.AdicionarAsync(CodPedido, new AdicionarItemRequest(2, 1), default));

        Assert.Equal(TipoErro.Conflito, erro.Tipo);
        Assert.Equal("Estoque insuficiente para Teclado: disponível 0.", erro.Message);
    }

    [Fact]
    public async Task ProdutoRepetido_RecusaSemBaixarEstoqueDeNovo()
    {
        var c = Montar(estoqueMonitor: 5);
        await c.Servico.AdicionarAsync(CodPedido, new AdicionarItemRequest(1, 1), default);

        var erro = await Assert.ThrowsAsync<DomainException>(() =>
            c.Servico.AdicionarAsync(CodPedido, new AdicionarItemRequest(1, 1), default));

        Assert.Equal("Produto já está no pedido. Altere a quantidade.", erro.Message);
        Assert.Equal(4, c.Banco.Produtos[1].Estoque);
        Assert.Single(c.Banco.Itens);
    }

    [Fact]
    public async Task ProdutoInexistente_RecusaComNaoEncontrado()
    {
        var c = Montar();

        var erro = await Assert.ThrowsAsync<DomainException>(() =>
            c.Servico.AdicionarAsync(CodPedido, new AdicionarItemRequest(99, 1), default));

        Assert.Equal(TipoErro.NaoEncontrado, erro.Tipo);
        Assert.Equal("Produto não encontrado.", erro.Message);
        Assert.Equal(1, c.Banco.Rollbacks);
    }

    [Fact]
    public async Task PedidoInexistente_RecusaComNaoEncontrado()
    {
        var c = Montar();

        var erro = await Assert.ThrowsAsync<DomainException>(() =>
            c.Servico.AdicionarAsync(999, new AdicionarItemRequest(1, 1), default));

        Assert.Equal(TipoErro.NaoEncontrado, erro.Tipo);
        Assert.Equal("Pedido não encontrado.", erro.Message);
        Assert.Equal(5, c.Banco.Produtos[1].Estoque);
    }

    [Fact]
    public async Task EstoqueDisputadoNoUltimoMomento_RecusaEDesfazAInsercao()
    {
        // Simula outra venda que tira o estoque entre a conferência do domínio e o UPDATE.
        var c = Montar(estoqueMonitor: 5,
            criarRepositorio: b => new EstoqueDisputadoRepositorio(new FakeItemPedidoRepository(b), b));

        var erro = await Assert.ThrowsAsync<DomainException>(() =>
            c.Servico.AdicionarAsync(CodPedido, new AdicionarItemRequest(1, 2), default));

        Assert.Equal(TipoErro.Conflito, erro.Tipo);
        Assert.Equal("Estoque insuficiente para Monitor: disponível 0.", erro.Message);
        Assert.Empty(c.Banco.Itens);
        Assert.Equal(1, c.Banco.Rollbacks);
        Assert.Equal(0m, c.Banco.Pedidos[CodPedido].ValorTotal);
    }

    [Fact]
    public async Task AlterarQuantidadeDentroDoEstoque_AjustaEstoqueItemETotal()
    {
        var c = Montar(estoqueMonitor: 3);
        ColocarItem(c.Banco, 1, 2, 500m);

        var resposta = await c.Servico.AlterarAsync(CodPedido, 1, new AlterarItemRequest(4, 500m), default);

        Assert.Equal(2000m, resposta.ValorTotal);
        Assert.Equal(1, c.Banco.Produtos[1].Estoque);
        Assert.Equal(4, c.Banco.Itens.Single().Quantidade);
        Assert.Equal(1, c.Banco.Commits);
    }

    [Fact]
    public async Task AlterarAcimaDoEstoque_RecusaComConflitoSemMudarNada()
    {
        var c = Montar(estoqueMonitor: 3);
        ColocarItem(c.Banco, 1, 2, 500m);

        var erro = await Assert.ThrowsAsync<DomainException>(() =>
            c.Servico.AlterarAsync(CodPedido, 1, new AlterarItemRequest(9, 500m), default));

        Assert.Equal(TipoErro.Conflito, erro.Tipo);
        Assert.Equal(3, c.Banco.Produtos[1].Estoque);
        Assert.Equal(2, c.Banco.Itens.Single().Quantidade);
        Assert.Equal(1, c.Banco.Rollbacks);
    }

    [Fact]
    public async Task ItemForaDoPedido_RecusaComNaoEncontrado()
    {
        var c = Montar(estoqueMonitor: 3);

        var erro = await Assert.ThrowsAsync<DomainException>(() =>
            c.Servico.AlterarAsync(CodPedido, 1, new AlterarItemRequest(1, 500m), default));

        Assert.Equal(TipoErro.NaoEncontrado, erro.Tipo);
        Assert.Equal("Item não encontrado no pedido.", erro.Message);
    }

    [Fact]
    public async Task RemoverItem_DevolveEstoqueERecalculaTotal()
    {
        var c = Montar(estoqueMonitor: 3);
        ColocarItem(c.Banco, 1, 2, 500m);

        var resposta = await c.Servico.RemoverAsync(CodPedido, 1, default);

        Assert.Equal(0m, resposta.ValorTotal);
        Assert.Empty(resposta.Itens);
        Assert.Equal(5, c.Banco.Produtos[1].Estoque);
        Assert.Empty(c.Banco.Itens);
        Assert.Equal(1, c.Banco.Commits);
    }

    [Fact]
    public async Task RemoverDuasVezes_DevolveEstoqueSoUmaVez()
    {
        var c = Montar(estoqueMonitor: 3);
        ColocarItem(c.Banco, 1, 2, 500m);
        await c.Servico.RemoverAsync(CodPedido, 1, default);

        var erro = await Assert.ThrowsAsync<DomainException>(() => c.Servico.RemoverAsync(CodPedido, 1, default));

        Assert.Equal(TipoErro.NaoEncontrado, erro.Tipo);
        Assert.Equal(5, c.Banco.Produtos[1].Estoque);
    }

    [Fact]
    public async Task FalhaAoAjustarEstoque_DesfazRemocaoDoItem()
    {
        var c = Montar(estoqueMonitor: 3, criarRepositorio: b => new FalhaNoEstoqueRepositorio(new FakeItemPedidoRepository(b)));
        ColocarItem(c.Banco, 1, 2, 500m);

        var erro = await Assert.ThrowsAsync<InvalidOperationException>(() => c.Servico.RemoverAsync(CodPedido, 1, default));

        Assert.Equal("falha simulada", erro.Message);
        Assert.Equal(1, c.Banco.Rollbacks);
        Assert.Equal(2, c.Banco.Itens.Single().Quantidade);
    }

    // Repositório que simula outra venda levando o estoque antes do UPDATE.
    private sealed class EstoqueDisputadoRepositorio(IItemPedidoRepository interno, FakeBanco banco) : IItemPedidoRepository
    {
        public Task<Pedido?> CarregarTravadoAsync(System.Data.Common.DbTransaction tx, int codPedido, CancellationToken ct) =>
            interno.CarregarTravadoAsync(tx, codPedido, ct);
        public Task<Produto?> ObterProdutoAsync(System.Data.Common.DbTransaction tx, int codProduto, CancellationToken ct) =>
            interno.ObterProdutoAsync(tx, codProduto, ct);
        public Task<bool> AjustarEstoqueAsync(System.Data.Common.DbTransaction tx, int codProduto, int diferenca, CancellationToken ct)
        {
            banco.Produtos[codProduto] = banco.Produtos[codProduto] with { Estoque = 0 };
            return Task.FromResult(false);
        }
        public Task InserirItemAsync(System.Data.Common.DbTransaction tx, ItemPedido item, CancellationToken ct) =>
            interno.InserirItemAsync(tx, item, ct);
        public Task AtualizarItemAsync(System.Data.Common.DbTransaction tx, ItemPedido item, CancellationToken ct) =>
            interno.AtualizarItemAsync(tx, item, ct);
        public Task RemoverItemAsync(System.Data.Common.DbTransaction tx, int codPedido, int codProduto, CancellationToken ct) =>
            interno.RemoverItemAsync(tx, codPedido, codProduto, ct);
        public Task AtualizarTotalAsync(System.Data.Common.DbTransaction tx, int codPedido, decimal valorTotal, CancellationToken ct) =>
            interno.AtualizarTotalAsync(tx, codPedido, valorTotal, ct);
    }

    // Repositório que lança erro inesperado no ajuste de estoque (a remoção já foi feita na transação).
    private sealed class FalhaNoEstoqueRepositorio(IItemPedidoRepository interno) : IItemPedidoRepository
    {
        public Task<Pedido?> CarregarTravadoAsync(System.Data.Common.DbTransaction tx, int codPedido, CancellationToken ct) =>
            interno.CarregarTravadoAsync(tx, codPedido, ct);
        public Task<Produto?> ObterProdutoAsync(System.Data.Common.DbTransaction tx, int codProduto, CancellationToken ct) =>
            interno.ObterProdutoAsync(tx, codProduto, ct);
        public Task<bool> AjustarEstoqueAsync(System.Data.Common.DbTransaction tx, int codProduto, int diferenca, CancellationToken ct) =>
            Task.FromException<bool>(new InvalidOperationException("falha simulada"));
        public Task InserirItemAsync(System.Data.Common.DbTransaction tx, ItemPedido item, CancellationToken ct) =>
            interno.InserirItemAsync(tx, item, ct);
        public Task AtualizarItemAsync(System.Data.Common.DbTransaction tx, ItemPedido item, CancellationToken ct) =>
            interno.AtualizarItemAsync(tx, item, ct);
        public Task RemoverItemAsync(System.Data.Common.DbTransaction tx, int codPedido, int codProduto, CancellationToken ct) =>
            interno.RemoverItemAsync(tx, codPedido, codProduto, ct);
        public Task AtualizarTotalAsync(System.Data.Common.DbTransaction tx, int codPedido, decimal valorTotal, CancellationToken ct) =>
            interno.AtualizarTotalAsync(tx, codPedido, valorTotal, ct);
    }

    [Fact]
    public async Task FalhaAoLerOPedidoAlterado_NaoGravaNada()
    {
        var c = Montar();
        var pedidos = new FakePedidoRepository(c.Banco) { FalhaAoLer = new InvalidOperationException("Conexão caiu.") };
        var servico = new ItemPedidoService(c.Fabrica, pedidos, new FakeItemPedidoRepository(c.Banco));

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            servico.AdicionarAsync(CodPedido, new AdicionarItemRequest(1, 2), default));

        Assert.Empty(c.Banco.Itens);
        Assert.Equal(5, c.Banco.Produtos[1].Estoque);
        Assert.Equal(0, c.Banco.Commits);
    }
}
