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
}

// Linha do cabeçalho do pedido; o Dapper preenche o record pelo nome das colunas (aliases).
public record PedidoCabecalho(int CodPedido, DateTimeOffset DataPedido, decimal ValorTotal,
    int CodCliente, string Cnpj, string Nome, string Email, DateTimeOffset DataCadastro);

public class PedidoRepository(IDbConnectionFactory fabrica) : IPedidoRepository
{
    public Task<int?> InserirPorCnpjAsync(string cnpj, CancellationToken ct) => throw new NotImplementedException();

    public Task<PaginaResponse<PedidoResumoResponse>> ListarAsync(DateTimeOffset? inicio,
        DateTimeOffset? fimExclusivo, int? codCliente, int page, int pageSize, CancellationToken ct) => throw new NotImplementedException();

    public async Task<PedidoResponse?> ObterAsync(int codPedido, CancellationToken ct)
    {
        const string sql = """
            SELECT p.CodPedido, p.DataPedido, p.ValorTotal,
                   c.CodCliente, c.CNPJ AS Cnpj, c.Nome, c.Email, c.DataCadastro
            FROM Pedido p
            JOIN Cliente c ON c.CodCliente = p.CodCliente
            WHERE p.CodPedido = @CodPedido;

            SELECT i.CodProduto, pr.Nome AS NomeProduto, i.Quantidade, i.PrecoUnitario,
                   i.Quantidade * i.PrecoUnitario AS Subtotal
            FROM ItensPedido i
            JOIN Produto pr ON pr.CodProduto = i.CodProduto
            WHERE i.CodPedido = @CodPedido
            ORDER BY pr.Nome;
            """;

        await using var conexao = await fabrica.OpenAsync(ct);
        using var multi = await conexao.QueryMultipleAsync(
            new CommandDefinition(sql, new { CodPedido = codPedido }, cancellationToken: ct));

        var cabecalho = await multi.ReadSingleOrDefaultAsync<PedidoCabecalho>();
        if (cabecalho is null)
            return null;

        var itens = (await multi.ReadAsync<ItemResponse>()).ToList();
        var cliente = new ClienteResponse(cabecalho.CodCliente, cabecalho.Cnpj, cabecalho.Nome, cabecalho.Email, cabecalho.DataCadastro);
        return new PedidoResponse(cabecalho.CodPedido, cliente, cabecalho.DataPedido, cabecalho.ValorTotal, itens);
    }
}
