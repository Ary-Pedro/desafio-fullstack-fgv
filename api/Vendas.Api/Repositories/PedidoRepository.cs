using System.Data.Common;
using Dapper;
using Vendas.Api.Data;
using Vendas.Api.Dtos;
using Vendas.Api.Models;

namespace Vendas.Api.Repositories;

public interface IPedidoRepository
{
    Task<int?> InserirPorCnpjAsync(DbTransaction tx, string cnpj, CancellationToken ct);
    Task<PaginaResponse<PedidoResumoResponse>> ListarAsync(DateTimeOffset? inicio,
        DateTimeOffset? fimExclusivo, int? codCliente, int page, int pageSize, CancellationToken ct);
    Task<PedidoResponse?> ObterAsync(int codPedido, CancellationToken ct);
    Task<PedidoResponse?> ObterAsync(DbTransaction tx, int codPedido, CancellationToken ct);
    Task<Pedido?> CarregarTravadoAsync(DbTransaction tx, int codPedido, CancellationToken ct);
    Task AtualizarTotalAsync(DbTransaction tx, int codPedido, decimal valorTotal, CancellationToken ct);
}

// Dados do pedido e do cliente, sem os itens. O Dapper preenche cada campo com a coluna de mesmo nome.
public record PedidoCabecalho(int CodPedido, DateTimeOffset DataPedido, decimal ValorTotal,
    int CodCliente, string Cnpj, string Nome, string Email, DateTimeOffset DataCadastro);

// As consultas montam direto a resposta da API (DTO).
// A classe Pedido só é usada para mudar itens, porque é lá que há regra de negócio.
public class PedidoRepository(IDbConnectionFactory fabrica) : IPedidoRepository
{
    // Procura o cliente e cria o pedido em um comando só. Se o CNPJ não tiver cadastro, nada é criado e devolve null.
    public Task<int?> InserirPorCnpjAsync(DbTransaction tx, string cnpj, CancellationToken ct)
    {
        const string sql = """
            INSERT INTO Pedido (CodCliente)
            OUTPUT INSERTED.CodPedido
            SELECT CodCliente FROM Cliente WHERE CNPJ = @Cnpj;
            """;

        // O CNPJ vai com o mesmo tipo da coluna, CHAR(14). Com outro tipo, o SQL Server poderia deixar de usar o índice.
        return tx.Connection!.QuerySingleOrDefaultAsync<int?>(new CommandDefinition(sql,
            new { Cnpj = new DbString { Value = cnpj, IsAnsi = true, IsFixedLength = true, Length = 14 } },
            transaction: tx, cancellationToken: ct));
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
        // No texto do SQL só entram trechos fixos. Os valores vão por parâmetro, o que evita injeção de SQL.
        var where = filtros.Count == 0 ? "" : "WHERE " + string.Join(" AND ", filtros);
        parametros.Add("Offset", (page - 1) * pageSize);
        parametros.Add("PageSize", pageSize);

        var sql = $"""
            -- O total e os pedidos da página são buscados em uma única ida ao banco.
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

    // Versão para usar dentro de uma transação.
    // Lê pela mesma conexão, então enxerga o que acabou de ser gravado e não abre uma segunda.
    public Task<PedidoResponse?> ObterAsync(DbTransaction tx, int codPedido, CancellationToken ct) =>
        LerAsync(tx.Connection!, tx, codPedido, ct);

    // UPDLOCK reserva o pedido até o fim da transação.
    // Se duas pessoas mudarem o mesmo pedido, uma espera a outra, e o total sai certo.
    public async Task<Pedido?> CarregarTravadoAsync(DbTransaction tx, int codPedido, CancellationToken ct)
    {
        var existe = await tx.Connection!.QuerySingleOrDefaultAsync<int?>(new CommandDefinition(
            "SELECT CodPedido FROM Pedido WITH (UPDLOCK, HOLDLOCK) WHERE CodPedido = @CodPedido",
            new { CodPedido = codPedido }, transaction: tx, cancellationToken: ct));
        if (existe is null)
            return null;

        var itens = await tx.Connection!.QueryAsync<ItemPedido>(new CommandDefinition(
            "SELECT CodPedido, CodProduto, Quantidade, PrecoUnitario FROM ItensPedido WHERE CodPedido = @CodPedido",
            new { CodPedido = codPedido }, transaction: tx, cancellationToken: ct));
        return new Pedido(codPedido, itens);
    }

    public Task AtualizarTotalAsync(DbTransaction tx, int codPedido, decimal valorTotal, CancellationToken ct) =>
        tx.Connection!.ExecuteAsync(new CommandDefinition(
            "UPDATE Pedido SET ValorTotal = @ValorTotal WHERE CodPedido = @CodPedido",
            new { CodPedido = codPedido, ValorTotal = valorTotal }, transaction: tx, cancellationToken: ct));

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
            -- Lê o produto sem esperar quem o está alterando. Sem isto, dois pedidos com os mesmos produtos poderiam
            -- ficar um esperando o outro. O estoque lido aqui só aparece na tela: quem decide a venda é a baixa do estoque.
            JOIN Produto pr WITH (READUNCOMMITTED) ON pr.CodProduto = i.CodProduto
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
