using Vendas.Api.Dtos;
using Vendas.Api.Models;
using Vendas.Api.Repositories;

namespace Vendas.Api.Services;

public interface IProdutoService
{
    Task<IReadOnlyList<ProdutoResponse>> ListarAsync(CancellationToken ct);
    Task<ProdutoResponse> CriarAsync(CriarProdutoRequest request, CancellationToken ct);
}

public class ProdutoService(IProdutoRepository repositorio) : IProdutoService
{
    public Task<IReadOnlyList<ProdutoResponse>> ListarAsync(CancellationToken ct) => repositorio.ListarAsync(ct);

    public Task<ProdutoResponse> CriarAsync(CriarProdutoRequest request, CancellationToken ct) =>
        repositorio.InserirAsync(Produto.Criar(request.Nome, request.Preco, request.Estoque), ct);
}
