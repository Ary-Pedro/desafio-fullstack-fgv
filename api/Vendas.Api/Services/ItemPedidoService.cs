using System.Data.Common;
using Vendas.Api.Data;
using Vendas.Api.Dtos;
using Vendas.Api.Errors;
using Vendas.Api.Models;
using Vendas.Api.Repositories;

namespace Vendas.Api.Services;

public interface IItemPedidoService
{
    Task<PedidoResponse> AdicionarAsync(int codPedido, AdicionarItemRequest r, CancellationToken ct);
    Task<PedidoResponse> AlterarAsync(int codPedido, int codProduto, AlterarItemRequest r, CancellationToken ct);
    Task<PedidoResponse> RemoverAsync(int codPedido, int codProduto, CancellationToken ct);
}

public class ItemPedidoService(IDbConnectionFactory fabrica, IPedidoRepository pedidos, IItemPedidoRepository repositorio) : IItemPedidoService
{
    public async Task<PedidoResponse> AdicionarAsync(int codPedido, AdicionarItemRequest r, CancellationToken ct)
    {
        await using var conexao = await fabrica.OpenAsync(ct);
        await using var tx = await conexao.BeginTransactionAsync(ct);
        var pedido = await CarregarPedidoAsync(tx, codPedido, ct);
        var produto = await ObterProdutoAsync(tx, r.CodProduto, ct);
        var item = pedido.AdicionarItem(produto, r.Quantidade);
        await AjustarEstoqueOuErroAsync(tx, produto.CodProduto, item.Quantidade, ct);
        await repositorio.InserirItemAsync(tx, item, ct);
        return await FinalizarAsync(tx, pedido, ct);
    }

    public async Task<PedidoResponse> AlterarAsync(int codPedido, int codProduto, AlterarItemRequest r, CancellationToken ct)
    {
        await using var conexao = await fabrica.OpenAsync(ct);
        await using var tx = await conexao.BeginTransactionAsync(ct);
        var pedido = await CarregarPedidoAsync(tx, codPedido, ct);
        var produto = await ObterProdutoAsync(tx, codProduto, ct);
        var diferenca = pedido.AlterarItem(produto, r.Quantidade, r.PrecoUnitario);
        await AjustarEstoqueOuErroAsync(tx, codProduto, diferenca, ct);
        await repositorio.AtualizarItemAsync(tx, pedido.Itens.Single(i => i.CodProduto == codProduto), ct);
        return await FinalizarAsync(tx, pedido, ct);
    }

    public async Task<PedidoResponse> RemoverAsync(int codPedido, int codProduto, CancellationToken ct)
    {
        await using var conexao = await fabrica.OpenAsync(ct);
        await using var tx = await conexao.BeginTransactionAsync(ct);
        var pedido = await CarregarPedidoAsync(tx, codPedido, ct);
        var quantidade = pedido.RemoverItem(codProduto);
        await AjustarEstoqueOuErroAsync(tx, codProduto, -quantidade, ct);
        await repositorio.RemoverItemAsync(tx, codPedido, codProduto, ct);
        return await FinalizarAsync(tx, pedido, ct);
    }

    private async Task<Pedido> CarregarPedidoAsync(DbTransaction tx, int codPedido, CancellationToken ct) =>
        await repositorio.CarregarTravadoAsync(tx, codPedido, ct)
        ?? throw new DomainException(TipoErro.NaoEncontrado, "Pedido não encontrado.");

    private async Task<Produto> ObterProdutoAsync(DbTransaction tx, int codProduto, CancellationToken ct) =>
        await repositorio.ObterProdutoAsync(tx, codProduto, ct)
        ?? throw new DomainException(TipoErro.NaoEncontrado, "Produto não encontrado.");

    private async Task AjustarEstoqueOuErroAsync(DbTransaction tx, int codProduto, int diferenca, CancellationToken ct)
    {
        if (await repositorio.AjustarEstoqueAsync(tx, codProduto, diferenca, ct))
            return;

        var atual = await ObterProdutoAsync(tx, codProduto, ct);
        throw new DomainException(TipoErro.Conflito, $"Estoque insuficiente para {atual.Nome}: disponível {atual.Estoque}.");
    }

    private async Task<PedidoResponse> FinalizarAsync(DbTransaction tx, Pedido pedido, CancellationToken ct)
    {
        await repositorio.AtualizarTotalAsync(tx, pedido.CodPedido, pedido.ValorTotal, ct);
        await tx.CommitAsync(CancellationToken.None);
        return await pedidos.ObterAsync(pedido.CodPedido, ct)
            ?? throw new DomainException(TipoErro.NaoEncontrado, "Pedido não encontrado.");
    }
}
