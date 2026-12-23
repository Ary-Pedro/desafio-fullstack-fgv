using System.Data;
using Vendas.Api.Data;
using Vendas.Api.Dtos;
using Vendas.Api.Models;
using Vendas.Api.Repositories;

namespace Vendas.Api.Services;

public interface IRelatorioVendasService
{
    Task<ResumoVendasResponse> GerarAsync(DateOnly dataInicio, DateOnly dataFim, CancellationToken ct);
    Task<IReadOnlyList<VendaDiariaResponse>> ListarAsync(DateOnly dataInicio, DateOnly dataFim, CancellationToken ct);
}

// O resumo fica pronto em uma tabela, para a consulta não somar todos os itens a cada vez.
// Por isso, ele precisa ser gerado de novo quando os pedidos mudam.
public class RelatorioVendasService(IDbConnectionFactory fabrica, IRelatorioVendasRepository repositorio) : IRelatorioVendasService
{
    public async Task<ResumoVendasResponse> GerarAsync(DateOnly dataInicio, DateOnly dataFim, CancellationToken ct)
    {
        var (inicio, fimExclusivo) = PeriodoBrasilia.Intervalo(dataInicio, dataFim);

        // Serializable impede que os pedidos do período mudem enquanto o resumo é gerado.
        await using var conexao = await fabrica.OpenAsync(ct);
        await using var tx = await conexao.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        var itens = await repositorio.ExtrairItensAsync(tx, inicio, fimExclusivo, ct);
        var linhas = EtlVendas.Agregar(itens);
        await repositorio.ApagarPeriodoAsync(tx, dataInicio, dataFim, ct);
        await repositorio.InserirAsync(tx, linhas, ct);
        await tx.CommitAsync(CancellationToken.None);
        return new ResumoVendasResponse(linhas.Count);
    }

    public Task<IReadOnlyList<VendaDiariaResponse>> ListarAsync(DateOnly dataInicio, DateOnly dataFim, CancellationToken ct)
    {
        PeriodoBrasilia.Validar(dataInicio, dataFim);
        return repositorio.ListarAsync(dataInicio, dataFim, ct);
    }
}
