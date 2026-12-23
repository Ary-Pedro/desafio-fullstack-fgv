using Vendas.Api.Dtos;
using Vendas.Api.Models;
using Vendas.Api.Repositories;

namespace Vendas.Api.Services;

public interface IClienteService
{
    Task<IReadOnlyList<ClienteResponse>> ListarAsync(CancellationToken ct);
    Task<ClienteResponse> CriarAsync(CriarClienteRequest request, CancellationToken ct);
}

public class ClienteService(IClienteRepository repositorio) : IClienteService
{
    public Task<IReadOnlyList<ClienteResponse>> ListarAsync(CancellationToken ct) => repositorio.ListarAsync(ct);

    public Task<ClienteResponse> CriarAsync(CriarClienteRequest request, CancellationToken ct) =>
        repositorio.InserirAsync(Cliente.Criar(request.Cnpj, request.Nome, request.Email), ct);
}
