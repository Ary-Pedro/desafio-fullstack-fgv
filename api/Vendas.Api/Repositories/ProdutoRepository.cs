using System.Data.Common;
using Dapper;
using Vendas.Api.Data;
using Vendas.Api.Dtos;
using Vendas.Api.Models;

namespace Vendas.Api.Repositories;

public interface IProdutoRepository
{
    Task<PaginaResponse<ProdutoResponse>> ListarAsync(string? busca, int page, int pageSize, CancellationToken ct);
    Task<ProdutoResponse?> SomarEstoqueAsync(int codProduto, int quantidade, CancellationToken ct);
    Task<ProdutoResponse?> ObterAsync(int codProduto, CancellationToken ct);
    Task<ProdutoResponse> InserirAsync(Produto produto, CancellationToken ct);
    Task<Produto?> ObterTravadoAsync(DbTransaction tx, int codProduto, CancellationToken ct);
    Task<bool> AjustarEstoqueAsync(DbTransaction tx, int codProduto, int diferenca, CancellationToken ct);
}

public class ProdutoRepository(IDbConnectionFactory fabrica) : IProdutoRepository
{
    public async Task<PaginaResponse<ProdutoResponse>> ListarAsync(string? busca, int page, int pageSize, CancellationToken ct)
    {
        var parametros = new DynamicParameters();
        var where = "";
        if (busca is not null)
        {
            // CI_AI faz a busca ignorar maiúsculas e acentos: "agua" encontra "Água".
            where = "WHERE Nome COLLATE Latin1_General_CI_AI LIKE @Padrao ESCAPE '\\'";
            parametros.Add("Padrao", Busca.Padrao(busca));
        }
        parametros.Add("Offset", (page - 1) * pageSize);
        parametros.Add("PageSize", pageSize);

        var sql = $"""
            SELECT COUNT(*) FROM Produto {where};

            SELECT CodProduto, Nome, Preco, Estoque
            FROM Produto
            {where}
            ORDER BY Nome, CodProduto
            OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY;
            """;

        await using var conexao = await fabrica.OpenAsync(ct);
        using var multi = await conexao.QueryMultipleAsync(new CommandDefinition(sql, parametros, cancellationToken: ct));

        var total = await multi.ReadSingleAsync<int>();
        var itens = (await multi.ReadAsync<ProdutoResponse>()).ToList();
        return new PaginaResponse<ProdutoResponse>(itens, total, page, pageSize);
    }

    // Confere o estoque máximo e soma no mesmo comando. Assim, duas entradas ao mesmo tempo não passam do limite.
    // Devolve null quando nada mudou: o produto não existe ou o limite seria ultrapassado.
    public async Task<ProdutoResponse?> SomarEstoqueAsync(int codProduto, int quantidade, CancellationToken ct)
    {
        const string sql = """
            UPDATE Produto
            SET Estoque = Estoque + @Quantidade
            OUTPUT INSERTED.CodProduto, INSERTED.Nome, INSERTED.Preco, INSERTED.Estoque
            WHERE CodProduto = @CodProduto AND Estoque + @Quantidade <= @EstoqueMaximo;
            """;

        await using var conexao = await fabrica.OpenAsync(ct);
        return await conexao.QuerySingleOrDefaultAsync<ProdutoResponse>(new CommandDefinition(sql,
            new { CodProduto = codProduto, Quantidade = quantidade, EstoqueMaximo = Limites.EstoqueMaximo },
            cancellationToken: ct));
    }

    public async Task<ProdutoResponse?> ObterAsync(int codProduto, CancellationToken ct)
    {
        const string sql = "SELECT CodProduto, Nome, Preco, Estoque FROM Produto WHERE CodProduto = @CodProduto;";

        await using var conexao = await fabrica.OpenAsync(ct);
        return await conexao.QuerySingleOrDefaultAsync<ProdutoResponse>(
            new CommandDefinition(sql, new { CodProduto = codProduto }, cancellationToken: ct));
    }

    public async Task<ProdutoResponse> InserirAsync(Produto produto, CancellationToken ct)
    {
        const string sql = """
            INSERT INTO Produto (Nome, Preco, Estoque)
            OUTPUT INSERTED.CodProduto, INSERTED.Nome, INSERTED.Preco, INSERTED.Estoque
            VALUES (@Nome, @Preco, @Estoque);
            """;

        await using var conexao = await fabrica.OpenAsync(ct);
        return await conexao.QuerySingleAsync<ProdutoResponse>(
            new CommandDefinition(sql, new { produto.Nome, produto.Preco, produto.Estoque }, cancellationToken: ct));
    }

    // UPDLOCK reserva o produto até o fim da transação.
    // Assim, ninguém leva a última unidade entre a conferência do estoque e a baixa.
    public Task<Produto?> ObterTravadoAsync(DbTransaction tx, int codProduto, CancellationToken ct) =>
        tx.Connection!.QuerySingleOrDefaultAsync<Produto>(new CommandDefinition(
            "SELECT CodProduto, Nome, Preco, Estoque FROM Produto WITH (UPDLOCK) WHERE CodProduto = @CodProduto",
            new { CodProduto = codProduto }, transaction: tx, cancellationToken: ct));

    // Diferença positiva tira do estoque, e negativa devolve. O WHERE impede que o estoque fique negativo.
    // O estoque máximo não é conferido aqui, para que remover um item nunca seja recusado.
    public async Task<bool> AjustarEstoqueAsync(DbTransaction tx, int codProduto, int diferenca, CancellationToken ct)
    {
        var linhas = await tx.Connection!.ExecuteAsync(new CommandDefinition(
            "UPDATE Produto SET Estoque = Estoque - @Diferenca WHERE CodProduto = @CodProduto AND Estoque >= @Diferenca",
            new { CodProduto = codProduto, Diferenca = diferenca }, transaction: tx, cancellationToken: ct));
        return linhas == 1;
    }
}
