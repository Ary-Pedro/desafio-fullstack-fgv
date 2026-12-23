using Vendas.Api.Errors;
using Vendas.Api.Models;
using Pedidos = Vendas.Api.Models.Pedido;

namespace Vendas.Api.Tests.Unitarios;

public class PedidoLimitesTests
{
    private const decimal Quatrilhao = 1_000_000_000_000_000m;

    private static ItemPedido Item(int codProduto, decimal preco) =>
        new() { CodPedido = 1, CodProduto = codProduto, Quantidade = 1, PrecoUnitario = preco };

    private static Produto Produto(int codProduto) => new(codProduto, "Item", 1m, 10);

    [Fact]
    public void Alterar_NaoContaDuasVezesOItemQueEstaSendoAlterado()
    {
        var pedido = new Pedidos(1, [Item(1, 6 * Quatrilhao), Item(2, Quatrilhao)]);

        pedido.AlterarItem(Produto(1), 1, 8 * Quatrilhao);

        Assert.Equal(9 * Quatrilhao, pedido.ValorTotal);
    }

    [Theory]
    [InlineData(11, "Subtotal do item acima do limite do sistema.")]
    [InlineData(5, "Total do pedido acima do limite do sistema.")]
    public void Alterar_AcimaDoLimite_DizQualValorEstourou(int quatrilhoes, string mensagem)
    {
        var pedido = new Pedidos(1, [Item(1, Quatrilhao), Item(2, 6 * Quatrilhao)]);

        var erro = Assert.Throws<DomainException>(() => pedido.AlterarItem(Produto(1), 1, quatrilhoes * Quatrilhao));

        Assert.Equal(mensagem, erro.Message);
    }
}
