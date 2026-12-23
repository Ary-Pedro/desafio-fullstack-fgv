using Vendas.Api.Dtos;
using Vendas.Api.Models;
using Vendas.Api.Repositories;

namespace Vendas.Api.Services;

public interface IClienteService
{
    Task<PaginaResponse<ClienteResponse>> ListarAsync(string? busca, int page, int pageSize, CancellationToken ct);
    Task<ClienteResponse> ObterAsync(int codCliente, CancellationToken ct);
    Task<ClienteResponse> CriarAsync(CriarClienteRequest request, CancellationToken ct);
}

public class ClienteService(IClienteRepository repositorio) : IClienteService
{
    public Task<PaginaResponse<ClienteResponse>> ListarAsync(string? busca, int page, int pageSize, CancellationToken ct) =>
        repositorio.ListarAsync(Busca.Termo(busca), page, pageSize, ct);

    public async Task<ClienteResponse> ObterAsync(int codCliente, CancellationToken ct) =>
        await repositorio.ObterAsync(codCliente, ct) ?? throw Cliente.NaoEncontrado();

    public Task<ClienteResponse> CriarAsync(CriarClienteRequest request, CancellationToken ct) =>
        repositorio.InserirAsync(Cliente.Criar(request.Cnpj, request.Nome, request.Email), ct);
}
