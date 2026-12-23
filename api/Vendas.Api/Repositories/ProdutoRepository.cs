using Vendas.Api.Dtos;
using Vendas.Api.Models;

namespace Vendas.Api.Repositories;

public interface IProdutoRepository
{
    Task<IReadOnlyList<ProdutoResponse>> ListarAsync(CancellationToken ct);
    Task<ProdutoResponse> InserirAsync(Produto produto, CancellationToken ct);
}

public class ProdutoRepository : IProdutoRepository
{
    public Task<IReadOnlyList<ProdutoResponse>> ListarAsync(CancellationToken ct) => throw new NotImplementedException();
    public Task<ProdutoResponse> InserirAsync(Produto produto, CancellationToken ct) => throw new NotImplementedException();
}
