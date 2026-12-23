using Vendas.Api.Dtos;
using Vendas.Api.Errors;
using Vendas.Api.Repositories;

namespace Vendas.Api.Services;

public interface IPedidoService
{
    Task<PedidoResponse> CriarAsync(CriarPedidoRequest r, CancellationToken ct);
    Task<PaginaResponse<PedidoResumoResponse>> ListarAsync(DateOnly? dataInicio, DateOnly? dataFim,
        int? codCliente, int page, int pageSize, CancellationToken ct);
    Task<PedidoResponse> ObterAsync(int codPedido, CancellationToken ct);
}

public class PedidoService(IPedidoRepository repositorio) : IPedidoService
{
    public Task<PedidoResponse> CriarAsync(CriarPedidoRequest r, CancellationToken ct) => throw new NotImplementedException();

    public Task<PaginaResponse<PedidoResumoResponse>> ListarAsync(DateOnly? dataInicio, DateOnly? dataFim,
        int? codCliente, int page, int pageSize, CancellationToken ct) => throw new NotImplementedException();

    public async Task<PedidoResponse> ObterAsync(int codPedido, CancellationToken ct)
    {
        var pedido = await repositorio.ObterAsync(codPedido, ct);
        return pedido ?? throw new DomainException(TipoErro.NaoEncontrado, "Pedido não encontrado.");
    }
}
