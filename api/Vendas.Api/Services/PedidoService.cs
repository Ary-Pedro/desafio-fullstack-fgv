using Vendas.Api.Dtos;
using Vendas.Api.Errors;
using Vendas.Api.Models;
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
    public async Task<PedidoResponse> CriarAsync(CriarPedidoRequest r, CancellationToken ct)
    {
        if (!Cnpj.Validar(r.Cnpj))
            throw new DomainException(TipoErro.Validacao, "CNPJ inválido.");

        var codPedido = await repositorio.InserirPorCnpjAsync(Cnpj.Normalizar(r.Cnpj), ct)
            ?? throw new DomainException(TipoErro.NaoEncontrado, "Cliente não cadastrado para este CNPJ.");

        return await ObterAsync(codPedido, ct);
    }

    public Task<PaginaResponse<PedidoResumoResponse>> ListarAsync(DateOnly? dataInicio, DateOnly? dataFim,
        int? codCliente, int page, int pageSize, CancellationToken ct)
    {
        if (dataInicio > dataFim)
            throw new DomainException(TipoErro.Validacao, "Data inicial maior que a data final.");

        var fuso = TimeZoneInfo.FindSystemTimeZoneById("America/Sao_Paulo");
        // Sem limite no extremo do intervalo, em vez de estourar DateTimeOffset.
        var inicio = dataInicio is { } i && i != DateOnly.MinValue ? Meia(i, fuso) : (DateTimeOffset?)null;
        var fimExclusivo = dataFim is { } f && f != DateOnly.MaxValue ? Meia(f.AddDays(1), fuso) : (DateTimeOffset?)null;

        return repositorio.ListarAsync(inicio, fimExclusivo, codCliente, page, pageSize, ct);
    }

    private static DateTimeOffset Meia(DateOnly dia, TimeZoneInfo fuso)
    {
        var local = dia.ToDateTime(TimeOnly.MinValue);
        return new DateTimeOffset(local, fuso.GetUtcOffset(local));
    }

    public async Task<PedidoResponse> ObterAsync(int codPedido, CancellationToken ct)
    {
        var pedido = await repositorio.ObterAsync(codPedido, ct);
        return pedido ?? throw new DomainException(TipoErro.NaoEncontrado, "Pedido não encontrado.");
    }
}
