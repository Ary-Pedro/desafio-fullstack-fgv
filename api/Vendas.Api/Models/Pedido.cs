using Vendas.Api.Errors;

namespace Vendas.Api.Models;

public class Pedido
{
    private readonly List<ItemPedido> _itens;

    public Pedido(int codPedido, IEnumerable<ItemPedido> itens)
    {
        CodPedido = codPedido;
        _itens = itens.ToList();
    }

    public static DomainException NaoEncontrado() => new(TipoErro.NaoEncontrado, "Pedido não encontrado.");

    public int CodPedido { get; }
    public IReadOnlyCollection<ItemPedido> Itens => _itens;
    public decimal ValorTotal => _itens.Sum(i => i.Subtotal);

    public ItemPedido AdicionarItem(Produto produto, int quantidade)
    {
        if (_itens.Any(i => i.CodProduto == produto.CodProduto))
            throw new DomainException(TipoErro.Conflito, "Produto já está no pedido. Altere a quantidade.");
        if (quantidade > produto.Estoque)
            throw produto.EstoqueInsuficiente();

        var item = new ItemPedido { CodPedido = CodPedido, CodProduto = produto.CodProduto, Quantidade = quantidade, PrecoUnitario = produto.Preco };
        ValidarLimites(ValorTotal, item.Subtotal);
        _itens.Add(item);
        return item;
    }

    // Devolve a diferença de quantidade (nova - antiga), que o estoque absorve.
    public int AlterarItem(Produto produto, int quantidade, decimal preco)
    {
        Produto.ValidarCasasDecimais(preco);

        var item = ItemOuErro(produto.CodProduto);
        var diferenca = quantidade - item.Quantidade;
        if (diferenca > produto.Estoque)
            throw produto.EstoqueInsuficiente();
        ValidarLimites(ValorTotal - item.Subtotal, quantidade * preco);

        item.Quantidade = quantidade;
        item.PrecoUnitario = preco;
        return diferenca;
    }

    // Devolve a quantidade removida, que volta ao estoque.
    public int RemoverItem(int codProduto)
    {
        var item = ItemOuErro(codProduto);
        _itens.Remove(item);
        return item.Quantidade;
    }

    private static void ValidarLimites(decimal totalSemItem, decimal subtotal)
    {
        var limite = Limites.ValorMaximo.ToString(System.Globalization.CultureInfo.InvariantCulture);
        if (subtotal > Limites.ValorMaximo)
            throw new DomainException(TipoErro.Conflito, "Subtotal do item acima do limite do sistema.", "Subtotal", limite);
        if (totalSemItem + subtotal > Limites.ValorMaximo)
            throw new DomainException(TipoErro.Conflito, "Total do pedido acima do limite do sistema.", "ValorTotal", limite);
    }

    private ItemPedido ItemOuErro(int codProduto) =>
        _itens.FirstOrDefault(i => i.CodProduto == codProduto)
        ?? throw new DomainException(TipoErro.NaoEncontrado, "Item não encontrado no pedido.");
}
