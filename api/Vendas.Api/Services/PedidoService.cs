using Vendas.Api.Dtos;
using Vendas.Api.Errors;
using Vendas.Api.Models;
using Vendas.Api.Repositories;

namespace Vendas.Api.Services;

public interface IPedidoService
{
    Task<PedidoResponse> CriarAsync(CriarPedidoRequest request, CancellationToken ct);
    Task<PaginaResponse<PedidoResumoResponse>> ListarAsync(DateOnly? dataInicio, DateOnly? dataFim,
        int? codCliente, int page, int pageSize, CancellationToken ct);
    Task<PedidoResponse> ObterAsync(int codPedido, CancellationToken ct);
}

public class PedidoService(IPedidoRepository repositorio) : IPedidoService
{
    // O pedido começa vazio. Os itens são incluídos depois, e cada um já baixa o estoque.
    public async Task<PedidoResponse> CriarAsync(CriarPedidoRequest request, CancellationToken ct)
    {
        var codPedido = await repositorio.InserirPorCnpjAsync(Cnpj.NormalizarOuErro(request.Cnpj), ct)
            ?? throw new DomainException(TipoErro.NaoEncontrado, "Cliente não cadastrado para este CNPJ.");

        return await ObterAsync(codPedido, ct);
    }

    public Task<PaginaResponse<PedidoResumoResponse>> ListarAsync(DateOnly? dataInicio, DateOnly? dataFim,
        int? codCliente, int page, int pageSize, CancellationToken ct)
    {
        var (inicio, fimExclusivo) = PeriodoBrasilia.Intervalo(dataInicio, dataFim);
        return repositorio.ListarAsync(inicio, fimExclusivo, codCliente, page, pageSize, ct);
    }

    public async Task<PedidoResponse> ObterAsync(int codPedido, CancellationToken ct)
    {
        var pedido = await repositorio.ObterAsync(codPedido, ct);
        return pedido ?? throw Pedido.NaoEncontrado();
    }
}
