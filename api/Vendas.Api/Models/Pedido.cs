namespace Vendas.Api.Models;

// Só as assinaturas, por enquanto.
public class Pedido
{
    public Pedido(int codPedido, IEnumerable<ItemPedido> itens)
    {
        CodPedido = codPedido;
        Itens = itens.ToList();
    }

    public int CodPedido { get; }
    public IReadOnlyCollection<ItemPedido> Itens { get; }
    public decimal ValorTotal => throw new NotImplementedException();
    public ItemPedido AdicionarItem(Produto produto, int quantidade) => throw new NotImplementedException();
    public int AlterarItem(Produto produto, int quantidade, decimal preco) => throw new NotImplementedException();
    public int RemoverItem(int codProduto) => throw new NotImplementedException();
}
