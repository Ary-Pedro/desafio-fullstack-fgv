using Vendas.Api.Dtos;

namespace Vendas.Api.Services;

public interface IProdutoService
{
    Task<IReadOnlyList<ProdutoResponse>> ListarAsync(CancellationToken ct);
    Task<ProdutoResponse> CriarAsync(CriarProdutoRequest request, CancellationToken ct);
}

public class ProdutoService : IProdutoService
{
    public Task<IReadOnlyList<ProdutoResponse>> ListarAsync(CancellationToken ct) => throw new NotImplementedException();
    public Task<ProdutoResponse> CriarAsync(CriarProdutoRequest request, CancellationToken ct) => throw new NotImplementedException();
}
