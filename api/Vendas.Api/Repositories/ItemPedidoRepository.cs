using System.Data.Common;
using Dapper;
using Vendas.Api.Models;

namespace Vendas.Api.Repositories;

public interface IItemPedidoRepository
{
    Task InserirItemAsync(DbTransaction tx, ItemPedido item, CancellationToken ct);
    Task AtualizarItemAsync(DbTransaction tx, ItemPedido item, CancellationToken ct);
    Task RemoverItemAsync(DbTransaction tx, int codPedido, int codProduto, CancellationToken ct);
}

// Todos os métodos usam a transação aberta pelo Service. Assim, estoque, item e total são gravados juntos, ou nada é.
public class ItemPedidoRepository : IItemPedidoRepository
{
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
}
