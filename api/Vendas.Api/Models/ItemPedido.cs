namespace Vendas.Api.Models;

// Não muda depois de criado. Quem troca quantidade e preço é Pedido, que confere as regras.
public record ItemPedido
{
    public int CodPedido { get; init; }
    public int CodProduto { get; init; }
    public int Quantidade { get; init; }
    // Preço cobrado neste pedido. Começa igual ao do cadastro e pode ser negociado sem mudar o produto.
    public decimal PrecoUnitario { get; init; }
    // É calculado na hora, e não guardado, para estar sempre de acordo com a quantidade e o preço.
    public decimal Subtotal => Quantidade * PrecoUnitario;
}
