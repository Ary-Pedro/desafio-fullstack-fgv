using Vendas.Api.Errors;

namespace Vendas.Api.Models;

// Regras do pedido e dos seus itens. Não acessa o banco: recebe os dados já carregados e devolve o que deve ser gravado.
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
    // Sempre calculado a partir dos itens, nunca recebido de quem chama a API.
    public decimal ValorTotal => _itens.Sum(i => i.Subtotal);

    public ItemPedido AdicionarItem(Produto produto, int quantidade)
    {
        ValidarQuantidade(quantidade);
        // O mesmo produto só aparece uma vez no pedido. Para levar mais unidades, altera-se a quantidade.
        if (_itens.Any(i => i.CodProduto == produto.CodProduto))
            throw new DomainException(TipoErro.Conflito, "Produto já está no pedido. Altere a quantidade.");
        if (quantidade > produto.Estoque)
            throw produto.EstoqueInsuficiente();

        var item = new ItemPedido { CodPedido = CodPedido, CodProduto = produto.CodProduto, Quantidade = quantidade, PrecoUnitario = produto.Preco };
        ValidarLimites(ValorTotal, item.Subtotal);
        _itens.Add(item);
        return item;
    }

    // Devolve quanto deve sair do estoque. De 2 para 5 unidades, saem 3. De 5 para 2, o resultado é -3, e 3 voltam.
    public int AlterarItem(Produto produto, int quantidade, decimal preco)
    {
        ValidarQuantidade(quantidade);
        Produto.ValidarCasasDecimais(preco);

        var item = ItemOuErro(produto.CodProduto);
        var diferenca = quantidade - item.Quantidade;
        if (diferenca > produto.Estoque)
            throw produto.EstoqueInsuficiente();
        ValidarLimites(ValorTotal - item.Subtotal, quantidade * preco);

        _itens[_itens.IndexOf(item)] = item with { Quantidade = quantidade, PrecoUnitario = preco };
        return diferenca;
    }

    // Devolve a quantidade removida, que volta ao estoque.
    public int RemoverItem(int codProduto)
    {
        var item = ItemOuErro(codProduto);
        _itens.Remove(item);
        return item.Quantidade;
    }

    // Sem isto, uma quantidade negativa aumentaria o estoque em vez de baixar.
    private static void ValidarQuantidade(int quantidade)
    {
        if (quantidade is < 1 or > Limites.QuantidadeMaxima)
            throw new DomainException(TipoErro.Validacao, Limites.MensagemQuantidade);
    }

    // Avisa com uma mensagem clara, antes que o valor passe do que a coluna do banco suporta.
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
