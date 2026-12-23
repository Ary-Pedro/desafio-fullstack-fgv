using Vendas.Api.Data;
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

public class PedidoService(IDbConnectionFactory fabrica, IPedidoRepository repositorio) : IPedidoService
{
    // O pedido começa vazio. Os itens são incluídos depois, e cada um já baixa o estoque.
    public async Task<PedidoResponse> CriarAsync(CriarPedidoRequest request, CancellationToken ct)
    {
        var cnpj = Cnpj.NormalizarOuErro(request.Cnpj);
        await using var conexao = await fabrica.OpenAsync(ct);
        await using var tx = await conexao.BeginTransactionAsync(ct);
        var codPedido = await repositorio.InserirPorCnpjAsync(tx, cnpj, ct)
            ?? throw new DomainException(TipoErro.NaoEncontrado, "Cliente não cadastrado para este CNPJ.");
        // Lê o pedido antes de confirmar a transação. Se a leitura falhar, nada é gravado, e tentar de novo não cria outro pedido.
        var pedido = await repositorio.ObterAsync(tx, codPedido, ct)
            ?? throw Pedido.NaoEncontrado();
        await tx.CommitAsync(CancellationToken.None);
        return pedido;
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
