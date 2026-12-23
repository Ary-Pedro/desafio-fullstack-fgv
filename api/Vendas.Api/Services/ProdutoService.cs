using Vendas.Api.Dtos;
using Vendas.Api.Errors;
using Vendas.Api.Models;
using Vendas.Api.Repositories;

namespace Vendas.Api.Services;

public interface IProdutoService
{
    Task<PaginaResponse<ProdutoResponse>> ListarAsync(string? busca, int page, int pageSize, CancellationToken ct);
    Task<ProdutoResponse> ObterAsync(int codProduto, CancellationToken ct);
    Task<ProdutoResponse> EntradaEstoqueAsync(int codProduto, EntradaEstoqueRequest request, CancellationToken ct);
    Task<ProdutoResponse> CriarAsync(CriarProdutoRequest request, CancellationToken ct);
}

public class ProdutoService(IProdutoRepository repositorio) : IProdutoService
{
    public Task<PaginaResponse<ProdutoResponse>> ListarAsync(string? busca, int page, int pageSize, CancellationToken ct) =>
        repositorio.ListarAsync(Busca.Termo(busca), page, pageSize, ct);

    public async Task<ProdutoResponse> ObterAsync(int codProduto, CancellationToken ct) =>
        await repositorio.ObterAsync(codProduto, ct) ?? throw Produto.NaoEncontrado();

    public async Task<ProdutoResponse> EntradaEstoqueAsync(int codProduto, EntradaEstoqueRequest request, CancellationToken ct)
    {
        var produto = await repositorio.SomarEstoqueAsync(codProduto, request.Quantidade!.Value, ct);
        if (produto is not null)
            return produto;
        // Nada foi somado: ou o produto não existe (404, em ObterAsync), ou o estoque passaria do máximo (409).
        await ObterAsync(codProduto, ct);
        throw new DomainException(TipoErro.Conflito, Limites.MensagemEstoqueMaximo);
    }

    // No DTO, o estoque aceita null só para diferenciar "não enviado", que é erro, de zero, que é válido.
    public Task<ProdutoResponse> CriarAsync(CriarProdutoRequest request, CancellationToken ct) =>
        repositorio.InserirAsync(Produto.Criar(request.Nome, request.Preco, request.Estoque!.Value), ct);
}
