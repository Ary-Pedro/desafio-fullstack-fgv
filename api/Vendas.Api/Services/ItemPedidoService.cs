using System.Data.Common;
using Vendas.Api.Data;
using Vendas.Api.Dtos;
using Vendas.Api.Errors;
using Vendas.Api.Models;
using Vendas.Api.Repositories;

namespace Vendas.Api.Services;

public interface IItemPedidoService
{
    Task<PedidoResponse> AdicionarAsync(int codPedido, AdicionarItemRequest request, CancellationToken ct);
    Task<PedidoResponse> AlterarAsync(int codPedido, int codProduto, AlterarItemRequest request, CancellationToken ct);
    Task<PedidoResponse> RemoverAsync(int codPedido, int codProduto, CancellationToken ct);
}

// O estoque baixa assim que o item entra no pedido, porque não existe uma etapa de fechar o pedido.
// Se a baixa ficasse para depois, a mesma unidade poderia ser vendida duas vezes.
// Toda operação reserva primeiro o pedido e depois o produto. Em ordens diferentes, uma poderia travar a outra (deadlock).
public class ItemPedidoService(IDbConnectionFactory fabrica, IPedidoRepository pedidos, IItemPedidoRepository repositorio) : IItemPedidoService
{
    public async Task<PedidoResponse> AdicionarAsync(int codPedido, AdicionarItemRequest request, CancellationToken ct)
    {
        await using var conexao = await fabrica.OpenAsync(ct);
        await using var tx = await conexao.BeginTransactionAsync(ct);
        var pedido = await CarregarPedidoAsync(tx, codPedido, ct);
        var produto = await ObterProdutoAsync(tx, request.CodProduto, ct);
        var item = pedido.AdicionarItem(produto, request.Quantidade);
        await AjustarEstoqueOuErroAsync(tx, produto.CodProduto, item.Quantidade, ct);
        await repositorio.InserirItemAsync(tx, item, ct);
        return await FinalizarAsync(tx, pedido, ct);
    }

    public async Task<PedidoResponse> AlterarAsync(int codPedido, int codProduto, AlterarItemRequest request, CancellationToken ct)
    {
        await using var conexao = await fabrica.OpenAsync(ct);
        await using var tx = await conexao.BeginTransactionAsync(ct);
        var pedido = await CarregarPedidoAsync(tx, codPedido, ct);
        var produto = await ObterProdutoAsync(tx, codProduto, ct);
        var diferenca = pedido.AlterarItem(produto, request.Quantidade, request.PrecoUnitario);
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
        ?? throw Pedido.NaoEncontrado();

    private async Task<Produto> ObterProdutoAsync(DbTransaction tx, int codProduto, CancellationToken ct) =>
        await repositorio.ObterProdutoAsync(tx, codProduto, ct)
        ?? throw Produto.NaoEncontrado();

    private async Task AjustarEstoqueOuErroAsync(DbTransaction tx, int codProduto, int diferenca, CancellationToken ct)
    {
        if (await repositorio.AjustarEstoqueAsync(tx, codProduto, diferenca, ct))
            return;

        // Não deveria acontecer, porque o produto está reservado.
        // Se acontecer, lê o estoque de novo para mostrar o número certo no erro.
        var atual = await ObterProdutoAsync(tx, codProduto, ct);
        throw atual.EstoqueInsuficiente();
    }

    private async Task<PedidoResponse> FinalizarAsync(DbTransaction tx, Pedido pedido, CancellationToken ct)
    {
        await repositorio.AtualizarTotalAsync(tx, pedido.CodPedido, pedido.ValorTotal, ct);
        // Lê o pedido antes de confirmar a transação. Se a leitura falhar, nada é gravado.
        var resposta = await pedidos.ObterAsync(tx, pedido.CodPedido, ct)
            ?? throw Pedido.NaoEncontrado();
        // Mesmo que a pessoa feche a tela, a confirmação vai até o fim. Parar no meio deixaria dúvida se algo foi gravado.
        await tx.CommitAsync(CancellationToken.None);
        return resposta;
    }
}
