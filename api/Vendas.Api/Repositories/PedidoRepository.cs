using System.Data.Common;
using Dapper;
using Vendas.Api.Data;
using Vendas.Api.Dtos;

namespace Vendas.Api.Repositories;

public interface IPedidoRepository
{
    Task<int?> InserirPorCnpjAsync(string cnpj, CancellationToken ct);
    Task<PaginaResponse<PedidoResumoResponse>> ListarAsync(DateTimeOffset? inicio,
        DateTimeOffset? fimExclusivo, int? codCliente, int page, int pageSize, CancellationToken ct);
    Task<PedidoResponse?> ObterAsync(int codPedido, CancellationToken ct);
    Task<PedidoResponse?> ObterAsync(DbTransaction tx, int codPedido, CancellationToken ct);
}

// Linha do cabeçalho do pedido; o Dapper preenche o record pelo nome das colunas (aliases).
public record PedidoCabecalho(int CodPedido, DateTimeOffset DataPedido, decimal ValorTotal,
    int CodCliente, string Cnpj, string Nome, string Email, DateTimeOffset DataCadastro);

public class PedidoRepository(IDbConnectionFactory fabrica) : IPedidoRepository
{
    public async Task<int?> InserirPorCnpjAsync(string cnpj, CancellationToken ct)
    {
        const string sql = """
            INSERT INTO Pedido (CodCliente)
            OUTPUT INSERTED.CodPedido
            SELECT CodCliente FROM Cliente WHERE CNPJ = @Cnpj;
            """;

        await using var conexao = await fabrica.OpenAsync(ct);
        return await conexao.QuerySingleOrDefaultAsync<int?>(new CommandDefinition(sql,
            new { Cnpj = new DbString { Value = cnpj, IsAnsi = true, IsFixedLength = true, Length = 14 } },
            cancellationToken: ct));
    }

    public async Task<PaginaResponse<PedidoResumoResponse>> ListarAsync(DateTimeOffset? inicio,
        DateTimeOffset? fimExclusivo, int? codCliente, int page, int pageSize, CancellationToken ct)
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
        if (codCliente is not null)
        {
            filtros.Add("p.CodCliente = @CodCliente");
            parametros.Add("CodCliente", codCliente);
        }
        // Só trechos fixos entram no SQL; os valores vão por parâmetro.
        var where = filtros.Count == 0 ? "" : "WHERE " + string.Join(" AND ", filtros);
        parametros.Add("Offset", (page - 1) * pageSize);
        parametros.Add("PageSize", pageSize);

        var sql = $"""
            SELECT COUNT(*) FROM Pedido p {where};

            SELECT p.CodPedido, c.Nome AS NomeCliente, c.CNPJ AS Cnpj, p.DataPedido, p.ValorTotal
            FROM Pedido p
            JOIN Cliente c ON c.CodCliente = p.CodCliente
            {where}
            ORDER BY p.DataPedido DESC, p.CodPedido DESC
            OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY;
            """;

        await using var conexao = await fabrica.OpenAsync(ct);
        using var multi = await conexao.QueryMultipleAsync(new CommandDefinition(sql, parametros, cancellationToken: ct));

        var total = await multi.ReadSingleAsync<int>();
        var itens = (await multi.ReadAsync<PedidoResumoResponse>()).ToList();
        return new PaginaResponse<PedidoResumoResponse>(itens, total, page, pageSize);
    }

    public async Task<PedidoResponse?> ObterAsync(int codPedido, CancellationToken ct)
    {
        await using var conexao = await fabrica.OpenAsync(ct);
        return await LerAsync(conexao, null, codPedido, ct);
    }

    public Task<PedidoResponse?> ObterAsync(DbTransaction tx, int codPedido, CancellationToken ct) =>
        LerAsync(tx.Connection!, tx, codPedido, ct);

    private static async Task<PedidoResponse?> LerAsync(DbConnection conexao, DbTransaction? tx, int codPedido, CancellationToken ct)
    {
        const string sql = """
            SELECT p.CodPedido, p.DataPedido, p.ValorTotal,
                   c.CodCliente, c.CNPJ AS Cnpj, c.Nome, c.Email, c.DataCadastro
            FROM Pedido p
            JOIN Cliente c ON c.CodCliente = p.CodCliente
            WHERE p.CodPedido = @CodPedido;

            SELECT i.CodProduto, pr.Nome AS NomeProduto, i.Quantidade, i.PrecoUnitario,
                   i.Quantidade * i.PrecoUnitario AS Subtotal, pr.Estoque
            FROM ItensPedido i
            JOIN Produto pr ON pr.CodProduto = i.CodProduto
            WHERE i.CodPedido = @CodPedido
            ORDER BY pr.Nome;
            """;

        using var multi = await conexao.QueryMultipleAsync(
            new CommandDefinition(sql, new { CodPedido = codPedido }, transaction: tx, cancellationToken: ct));

        var cabecalho = await multi.ReadSingleOrDefaultAsync<PedidoCabecalho>();
        if (cabecalho is null)
            return null;

        var itens = (await multi.ReadAsync<ItemResponse>()).ToList();
        var cliente = new ClienteResponse(cabecalho.CodCliente, cabecalho.Cnpj, cabecalho.Nome, cabecalho.Email, cabecalho.DataCadastro);
        return new PedidoResponse(cabecalho.CodPedido, cliente, cabecalho.DataPedido, cabecalho.ValorTotal, itens);
    }
}
