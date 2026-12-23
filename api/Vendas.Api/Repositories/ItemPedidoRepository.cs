using System.Data.Common;
using Dapper;
using Vendas.Api.Models;

namespace Vendas.Api.Repositories;

public interface IItemPedidoRepository
{
    Task<Pedido?> CarregarTravadoAsync(DbTransaction tx, int codPedido, CancellationToken ct);
    Task<Produto?> ObterProdutoAsync(DbTransaction tx, int codProduto, CancellationToken ct);
    Task<bool> AjustarEstoqueAsync(DbTransaction tx, int codProduto, int diferenca, CancellationToken ct);
    Task InserirItemAsync(DbTransaction tx, ItemPedido item, CancellationToken ct);
    Task AtualizarItemAsync(DbTransaction tx, ItemPedido item, CancellationToken ct);
    Task RemoverItemAsync(DbTransaction tx, int codPedido, int codProduto, CancellationToken ct);
    Task AtualizarTotalAsync(DbTransaction tx, int codPedido, decimal valorTotal, CancellationToken ct);
}

// Todos os métodos usam a transação aberta pelo Service. Assim, estoque, item e total são gravados juntos, ou nada é.
public class ItemPedidoRepository : IItemPedidoRepository
{
    // UPDLOCK reserva o pedido até o fim da transação.
    // Se duas pessoas mudarem o mesmo pedido, uma espera a outra, e o total sai certo.
    public async Task<Pedido?> CarregarTravadoAsync(DbTransaction tx, int codPedido, CancellationToken ct)
    {
        var existe = await tx.Connection!.QuerySingleOrDefaultAsync<int?>(new CommandDefinition(
            "SELECT CodPedido FROM Pedido WITH (UPDLOCK, HOLDLOCK) WHERE CodPedido = @CodPedido",
            new { CodPedido = codPedido }, transaction: tx, cancellationToken: ct));
        if (existe is null)
            return null;

        var itens = await tx.Connection!.QueryAsync<ItemPedido>(new CommandDefinition(
            "SELECT CodPedido, CodProduto, Quantidade, PrecoUnitario FROM ItensPedido WHERE CodPedido = @CodPedido",
            new { CodPedido = codPedido }, transaction: tx, cancellationToken: ct));
        return new Pedido(codPedido, itens);
    }

    // UPDLOCK também reserva o produto.
    // Assim, ninguém leva a última unidade entre a conferência do estoque e a baixa.
    public Task<Produto?> ObterProdutoAsync(DbTransaction tx, int codProduto, CancellationToken ct) =>
        tx.Connection!.QuerySingleOrDefaultAsync<Produto>(new CommandDefinition(
            "SELECT CodProduto, Nome, Preco, Estoque FROM Produto WITH (UPDLOCK) WHERE CodProduto = @CodProduto",
            new { CodProduto = codProduto }, transaction: tx, cancellationToken: ct));

    // Diferença positiva tira do estoque, e negativa devolve. O WHERE impede que o estoque fique negativo.
    // O estoque máximo não é conferido aqui, para que remover um item nunca seja recusado.
    public async Task<bool> AjustarEstoqueAsync(DbTransaction tx, int codProduto, int diferenca, CancellationToken ct)
    {
        var linhas = await tx.Connection!.ExecuteAsync(new CommandDefinition(
            "UPDATE Produto SET Estoque = Estoque - @Diferenca WHERE CodProduto = @CodProduto AND Estoque >= @Diferenca",
            new { CodProduto = codProduto, Diferenca = diferenca }, transaction: tx, cancellationToken: ct));
        return linhas == 1;
    }

    public Task InserirItemAsync(DbTransaction tx, ItemPedido item, CancellationToken ct) =>
        tx.Connection!.ExecuteAsync(new CommandDefinition(
            "INSERT INTO ItensPedido (CodPedido, CodProduto, Quantidade, PrecoUnitario) VALUES (@CodPedido, @CodProduto, @Quantidade, @PrecoUnitario)",
            item, transaction: tx, cancellationToken: ct));

    public Task AtualizarItemAsync(DbTransaction tx, ItemPedido item, CancellationToken ct) =>
        tx.Connection!.ExecuteAsync(new CommandDefinition(
            "UPDATE ItensPedido SET Quantidade = @Quantidade, PrecoUnitario = @PrecoUnitario WHERE CodPedido = @CodPedido AND CodProduto = @CodProduto",
            item, transaction: tx, cancellationToken: ct));

    public Task RemoverItemAsync(DbTransaction tx, int codPedido, int codProduto, CancellationToken ct) =>
        tx.Connection!.ExecuteAsync(new CommandDefinition(
            "DELETE FROM ItensPedido WHERE CodPedido = @CodPedido AND CodProduto = @CodProduto",
            new { CodPedido = codPedido, CodProduto = codProduto }, transaction: tx, cancellationToken: ct));

    public Task AtualizarTotalAsync(DbTransaction tx, int codPedido, decimal valorTotal, CancellationToken ct) =>
        tx.Connection!.ExecuteAsync(new CommandDefinition(
            "UPDATE Pedido SET ValorTotal = @ValorTotal WHERE CodPedido = @CodPedido",
            new { CodPedido = codPedido, ValorTotal = valorTotal }, transaction: tx, cancellationToken: ct));
}
