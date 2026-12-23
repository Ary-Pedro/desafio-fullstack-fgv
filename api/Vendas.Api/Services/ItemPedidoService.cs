using Vendas.Api.Dtos;

namespace Vendas.Api.Services;

public interface IItemPedidoService
{
    Task<PedidoResponse> AdicionarAsync(int codPedido, AdicionarItemRequest r, CancellationToken ct);
    Task<PedidoResponse> AlterarAsync(int codPedido, int codProduto, AlterarItemRequest r, CancellationToken ct);
    Task<PedidoResponse> RemoverAsync(int codPedido, int codProduto, CancellationToken ct);
}

public class ItemPedidoService : IItemPedidoService
{
    public Task<PedidoResponse> AdicionarAsync(int codPedido, AdicionarItemRequest r, CancellationToken ct) => throw new NotImplementedException();
    public Task<PedidoResponse> AlterarAsync(int codPedido, int codProduto, AlterarItemRequest r, CancellationToken ct) => throw new NotImplementedException();
    public Task<PedidoResponse> RemoverAsync(int codPedido, int codProduto, CancellationToken ct) => throw new NotImplementedException();
}
