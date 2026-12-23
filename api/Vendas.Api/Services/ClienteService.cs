using Vendas.Api.Dtos;

namespace Vendas.Api.Services;

public interface IClienteService
{
    Task<IReadOnlyList<ClienteResponse>> ListarAsync(CancellationToken ct);
    Task<ClienteResponse> CriarAsync(CriarClienteRequest request, CancellationToken ct);
}

public class ClienteService : IClienteService
{
    public Task<IReadOnlyList<ClienteResponse>> ListarAsync(CancellationToken ct) => throw new NotImplementedException();
    public Task<ClienteResponse> CriarAsync(CriarClienteRequest request, CancellationToken ct) => throw new NotImplementedException();
}
