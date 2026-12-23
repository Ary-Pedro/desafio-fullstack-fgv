using Vendas.Api.Dtos;
using Vendas.Api.Models;

namespace Vendas.Api.Repositories;

public interface IClienteRepository
{
    Task<IReadOnlyList<ClienteResponse>> ListarAsync(CancellationToken ct);
    Task<ClienteResponse> InserirAsync(Cliente cliente, CancellationToken ct);
}

public class ClienteRepository : IClienteRepository
{
    public Task<IReadOnlyList<ClienteResponse>> ListarAsync(CancellationToken ct) => throw new NotImplementedException();
    public Task<ClienteResponse> InserirAsync(Cliente cliente, CancellationToken ct) => throw new NotImplementedException();
}
