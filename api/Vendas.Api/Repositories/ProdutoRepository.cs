using Dapper;
using Vendas.Api.Data;
using Vendas.Api.Dtos;
using Vendas.Api.Models;

namespace Vendas.Api.Repositories;

public interface IProdutoRepository
{
    Task<IReadOnlyList<ProdutoResponse>> ListarAsync(CancellationToken ct);
    Task<ProdutoResponse> InserirAsync(Produto produto, CancellationToken ct);
}

public class ProdutoRepository(IDbConnectionFactory fabrica) : IProdutoRepository
{
    public async Task<IReadOnlyList<ProdutoResponse>> ListarAsync(CancellationToken ct)
    {
        const string sql = """
            SELECT CodProduto, Nome, Preco, Estoque
            FROM Produto
            ORDER BY Nome;
            """;

        await using var conexao = await fabrica.OpenAsync(ct);
        var produtos = await conexao.QueryAsync<ProdutoResponse>(
            new CommandDefinition(sql, cancellationToken: ct));
        return produtos.ToList();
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
