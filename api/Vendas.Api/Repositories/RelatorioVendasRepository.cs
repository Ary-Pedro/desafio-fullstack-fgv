using System.Data;
using System.Data.Common;
using Dapper;
using Microsoft.Data.SqlClient;
using Vendas.Api.Data;
using Vendas.Api.Dtos;
using Vendas.Api.Models;

namespace Vendas.Api.Repositories;

public interface IRelatorioVendasRepository
{
    Task<IReadOnlyList<ItemVenda>> ExtrairItensAsync(DbTransaction tx, DateTimeOffset? inicio, DateTimeOffset? fimExclusivo, CancellationToken ct);
    Task ApagarPeriodoAsync(DbTransaction tx, DateOnly inicio, DateOnly fim, CancellationToken ct);
    Task InserirAsync(DbTransaction tx, IReadOnlyList<VendaDiaria> linhas, CancellationToken ct);
    Task<IReadOnlyList<VendaDiariaResponse>> ListarAsync(DateOnly inicio, DateOnly fim, CancellationToken ct);
}

// O Dapper lê a coluna DATE como DateTime. Este record recebe o valor assim, e a consulta o converte para DateOnly.
public record VendaDiariaLinha(DateTime Data, int CodProduto, string NomeProduto, int Quantidade, decimal Valor);

public class RelatorioVendasRepository(IDbConnectionFactory fabrica) : IRelatorioVendasRepository
{
    public async Task<IReadOnlyList<ItemVenda>> ExtrairItensAsync(DbTransaction tx, DateTimeOffset? inicio, DateTimeOffset? fimExclusivo, CancellationToken ct)
    {
        var filtros = new List<string>();
        var parametros = new DynamicParameters();
        if (inicio is not null)
        {
            filtros.Add("p.DataPedido >= @Inicio");
            parametros.Add("Inicio", inicio);
        }
        if (fimExclusivo is not null)
        {
            filtros.Add("p.DataPedido < @FimExclusivo");
            parametros.Add("FimExclusivo", fimExclusivo);
        }
        var where = filtros.Count == 0 ? "" : "WHERE " + string.Join(" AND ", filtros);

        var sql = $"""
            SELECT p.DataPedido, i.CodProduto, i.Quantidade, i.PrecoUnitario
            FROM ItensPedido i
            JOIN Pedido p ON p.CodPedido = i.CodPedido
            {where};
            """;

        var itens = await tx.Connection!.QueryAsync<ItemVenda>(new CommandDefinition(sql, parametros, transaction: tx, cancellationToken: ct));
        return itens.ToList();
    }

    // Apaga o resumo anterior do período, para ele poder ser gerado de novo quantas vezes for preciso.
    public Task ApagarPeriodoAsync(DbTransaction tx, DateOnly inicio, DateOnly fim, CancellationToken ct) =>
        tx.Connection!.ExecuteAsync(new CommandDefinition(
            "DELETE FROM RelVendaDiaria WHERE Data >= @Inicio AND Data <= @Fim",
            new { Inicio = inicio, Fim = fim }, transaction: tx, cancellationToken: ct));

    public async Task InserirAsync(DbTransaction tx, IReadOnlyList<VendaDiaria> linhas, CancellationToken ct)
    {
        using var tabela = new DataTable();
        tabela.Columns.Add("Data", typeof(DateTime));
        tabela.Columns.Add("CodProduto", typeof(int));
        tabela.Columns.Add("Quantidade", typeof(int));
        tabela.Columns.Add("Valor", typeof(decimal));
        foreach (var linha in linhas)
            tabela.Rows.Add(linha.Data.ToDateTime(TimeOnly.MinValue), linha.CodProduto, linha.Quantidade, linha.Valor);

        // Grava todas as linhas de uma vez, porque um INSERT por linha levaria segundos em um período longo.
        // CheckConstraints mantém as regras da tabela, que esse tipo de gravação ignora por padrão.
        using var copia = new SqlBulkCopy((SqlConnection)tx.Connection!, SqlBulkCopyOptions.CheckConstraints, (SqlTransaction)tx)
        {
            DestinationTableName = "RelVendaDiaria",
        };
        await copia.WriteToServerAsync(tabela, ct);
    }

    public async Task<IReadOnlyList<VendaDiariaResponse>> ListarAsync(DateOnly inicio, DateOnly fim, CancellationToken ct)
    {
        const string sql = """
            SELECT r.Data, r.CodProduto, pr.Nome AS NomeProduto, r.Quantidade, r.Valor
            FROM RelVendaDiaria r
            JOIN Produto pr ON pr.CodProduto = r.CodProduto
            WHERE r.Data >= @Inicio AND r.Data <= @Fim
            ORDER BY r.Data, pr.Nome, r.CodProduto;
            """;

        await using var conexao = await fabrica.OpenAsync(ct);
        var linhas = await conexao.QueryAsync<VendaDiariaLinha>(
            new CommandDefinition(sql, new { Inicio = inicio, Fim = fim }, cancellationToken: ct));
        return linhas
            .Select(l => new VendaDiariaResponse(DateOnly.FromDateTime(l.Data), l.CodProduto, l.NomeProduto, l.Quantidade, l.Valor))
            .ToList();
    }
}
