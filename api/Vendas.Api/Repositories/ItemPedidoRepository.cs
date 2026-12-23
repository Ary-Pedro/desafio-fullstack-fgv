using System.Data.Common;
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

public class ItemPedidoRepository : IItemPedidoRepository
{
    public Task<Pedido?> CarregarTravadoAsync(DbTransaction tx, int codPedido, CancellationToken ct) => throw new NotImplementedException();
    public Task<Produto?> ObterProdutoAsync(DbTransaction tx, int codProduto, CancellationToken ct) => throw new NotImplementedException();
    public Task<bool> AjustarEstoqueAsync(DbTransaction tx, int codProduto, int diferenca, CancellationToken ct) => throw new NotImplementedException();
    public Task InserirItemAsync(DbTransaction tx, ItemPedido item, CancellationToken ct) => throw new NotImplementedException();
    public Task AtualizarItemAsync(DbTransaction tx, ItemPedido item, CancellationToken ct) => throw new NotImplementedException();
    public Task RemoverItemAsync(DbTransaction tx, int codPedido, int codProduto, CancellationToken ct) => throw new NotImplementedException();
    public Task AtualizarTotalAsync(DbTransaction tx, int codPedido, decimal valorTotal, CancellationToken ct) => throw new NotImplementedException();
}
