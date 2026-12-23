using Dapper;
using Vendas.Api.Data;
using Vendas.Api.Dtos;
using Vendas.Api.Models;

namespace Vendas.Api.Repositories;

public interface IProdutoRepository
{
    Task<PaginaResponse<ProdutoResponse>> ListarAsync(string? busca, int page, int pageSize, CancellationToken ct);
    Task<ProdutoResponse?> SomarEstoqueAsync(int codProduto, int quantidade, CancellationToken ct);
    Task<bool> ExisteAsync(int codProduto, CancellationToken ct);
    Task<ProdutoResponse> InserirAsync(Produto produto, CancellationToken ct);
}

public class ProdutoRepository(IDbConnectionFactory fabrica) : IProdutoRepository
{
    public async Task<PaginaResponse<ProdutoResponse>> ListarAsync(string? busca, int page, int pageSize, CancellationToken ct)
    {
        var parametros = new DynamicParameters();
        var where = "";
        if (busca is not null)
        {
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

    // Um único UPDATE: o teto de estoque é checado na mesma instrução que soma, sem janela entre leitura e gravação.
    // Devolve null quando nada foi atualizado (produto inexistente ou teto atingido).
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

    public async Task<bool> ExisteAsync(int codProduto, CancellationToken ct)
    {
        const string sql = """
            SELECT CAST(CASE WHEN EXISTS (SELECT 1 FROM Produto WHERE CodProduto = @CodProduto) THEN 1 ELSE 0 END AS BIT);
            """;

        await using var conexao = await fabrica.OpenAsync(ct);
        return await conexao.QuerySingleAsync<bool>(new CommandDefinition(sql, new { CodProduto = codProduto }, cancellationToken: ct));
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
}
