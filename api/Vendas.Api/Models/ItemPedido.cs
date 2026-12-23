namespace Vendas.Api.Models;

public class ItemPedido
{
    public int CodPedido { get; set; }
    public int CodProduto { get; set; }
    public int Quantidade { get; set; }
    // Preço cobrado neste pedido. Começa igual ao do cadastro e pode ser negociado sem mudar o produto.
    public decimal PrecoUnitario { get; set; }
    // É calculado na hora, e não guardado, para estar sempre de acordo com a quantidade e o preço.
    public decimal Subtotal => Quantidade * PrecoUnitario;
}
