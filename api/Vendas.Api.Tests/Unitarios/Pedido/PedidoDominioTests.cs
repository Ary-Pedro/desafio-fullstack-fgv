using Vendas.Api.Errors;
using Vendas.Api.Models;
using Pedidos = Vendas.Api.Models.Pedido;

namespace Vendas.Api.Tests.Unitarios;

public class PedidoDominioTests
{
    private static Produto Monitor(int estoque = 5, decimal preco = 500m) => new(1, "Monitor", preco, estoque);
    private static Produto Teclado(int estoque = 3, decimal preco = 100m) => new(2, "Teclado", preco, estoque);

    [Fact]
    public void IncluirItens_TotalEhSomaDosSubtotais()
    {
        var pedido = new Pedidos(10, []);

        pedido.AdicionarItem(Monitor(), 2);
        pedido.AdicionarItem(Teclado(), 1);

        Assert.Equal(1100m, pedido.ValorTotal);
        Assert.Equal(2, pedido.Itens.Count);
    }

    [Fact]
    public void PedidoVazio_TotalZero()
    {
        Assert.Equal(0m, new Pedidos(10, []).ValorTotal);
    }

    [Fact]
    public void IncluirAcimaDoEstoque_RecusaComConflito()
    {
        var pedido = new Pedidos(10, []);

        var erro = Assert.Throws<DomainException>(() => pedido.AdicionarItem(Monitor(estoque: 1), 2));

        Assert.Equal(TipoErro.Conflito, erro.Tipo);
        Assert.Equal("Estoque", erro.Campo);
        Assert.Equal("1", erro.Limite);
        Assert.Empty(pedido.Itens);
        Assert.Equal(0m, pedido.ValorTotal);
    }

    [Fact]
    public void IncluirQuantidadeIgualAoEstoque_Aceita()
    {
        var pedido = new Pedidos(10, []);

        var item = pedido.AdicionarItem(Monitor(estoque: 2), 2);

        Assert.Equal(2, item.Quantidade);
        Assert.Equal(1000m, pedido.ValorTotal);
    }

    [Fact]
    public void ProdutoJaNoPedido_RecusaComConflitoSemCampo()
    {
        var pedido = new Pedidos(10, []);
        pedido.AdicionarItem(Monitor(), 1);

        var erro = Assert.Throws<DomainException>(() => pedido.AdicionarItem(Monitor(), 1));

        Assert.Equal(TipoErro.Conflito, erro.Tipo);
        Assert.Equal("Produto já está no pedido. Altere a quantidade.", erro.Message);
        Assert.Null(erro.Campo);
        Assert.Single(pedido.Itens);
    }

    [Fact]
    public void ProdutoJaNoPedidoAcimaDoEstoque_MensagemDeRepetidoTemPrioridade()
    {
        var pedido = new Pedidos(10, []);
        pedido.AdicionarItem(Monitor(estoque: 5), 1);

        var erro = Assert.Throws<DomainException>(() => pedido.AdicionarItem(Monitor(estoque: 0), 9));

        Assert.Equal("Produto já está no pedido. Altere a quantidade.", erro.Message);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(100_001)]
    public void QuantidadeForaDoLimite_RecusaSemMudarOPedido(int quantidade)
    {
        var pedido = new Pedidos(10, []);
        pedido.AdicionarItem(Monitor(), 2);

        var aoIncluir = Assert.Throws<DomainException>(() => pedido.AdicionarItem(Teclado(), quantidade));
        var aoAlterar = Assert.Throws<DomainException>(() => pedido.AlterarItem(Monitor(), quantidade, 500m));

        Assert.Equal(TipoErro.Validacao, aoIncluir.Tipo);
        Assert.Equal("Quantidade deve estar entre 1 e 100.000.", aoAlterar.Message);
        Assert.Equal(1000m, pedido.ValorTotal);
    }

    [Fact]
    public void SubtotalAcimaDoLimite_RecusaComConflito()
    {
        var pedido = new Pedidos(10, []);

        var erro = Assert.Throws<DomainException>(() =>
            pedido.AdicionarItem(new Produto(3, "Caro", Limites.ValorMaximo, 10), 2));

        Assert.Equal(TipoErro.Conflito, erro.Tipo);
        Assert.Equal("Subtotal", erro.Campo);
        Assert.Equal("9999999999999999.99", erro.Limite);
        Assert.Empty(pedido.Itens);
    }

    [Fact]
    public void TotalNoLimiteExato_Aceita()
    {
        var pedido = new Pedidos(10, []);
        pedido.AdicionarItem(new Produto(3, "Caro", Limites.ValorMaximo, 10), 1);

        Assert.Equal(Limites.ValorMaximo, pedido.ValorTotal);
    }

    [Fact]
    public void TotalAcimaDoLimite_RecusaComConflitoNoValorTotal()
    {
        var pedido = new Pedidos(10, []);
        pedido.AdicionarItem(new Produto(3, "Caro", Limites.ValorMaximo, 10), 1);

        var erro = Assert.Throws<DomainException>(() => pedido.AdicionarItem(new Produto(4, "Centavo", 0.01m, 10), 1));

        Assert.Equal("ValorTotal", erro.Campo);
        Assert.Equal(Limites.ValorMaximo, pedido.ValorTotal);
        Assert.Single(pedido.Itens);
    }

    [Fact]
    public void AlterarQuantidadeDentroDoEstoque_DevolveDiferencaEAtualizaTotal()
    {
        var pedido = new Pedidos(10, []);
        pedido.AdicionarItem(Monitor(), 2);

        var diferenca = pedido.AlterarItem(Monitor(), 4, 500m);

        Assert.Equal(2, diferenca);
        Assert.Equal(4, pedido.Itens.Single().Quantidade);
        Assert.Equal(2000m, pedido.ValorTotal);
    }

    [Fact]
    public void ReduzirQuantidade_DevolveDiferencaNegativa()
    {
        var pedido = new Pedidos(10, []);
        pedido.AdicionarItem(Monitor(), 4);

        var diferenca = pedido.AlterarItem(Monitor(), 1, 500m);

        Assert.Equal(-3, diferenca);
        Assert.Equal(500m, pedido.ValorTotal);
    }

    [Fact]
    public void QuantidadeAlemDoEstoque_RecusaComConflito()
    {
        var pedido = new Pedidos(10, []);
        pedido.AdicionarItem(Monitor(estoque: 5), 2);

        var erro = Assert.Throws<DomainException>(() => pedido.AlterarItem(Monitor(estoque: 5), 8, 500m));

        Assert.Equal(TipoErro.Conflito, erro.Tipo);
        Assert.Equal("Estoque", erro.Campo);
        Assert.Equal(2, pedido.Itens.Single().Quantidade);
    }

    [Fact]
    public void QuantidadeAteOLimiteDoEstoque_Aceita()
    {
        var pedido = new Pedidos(10, []);
        pedido.AdicionarItem(Monitor(estoque: 5), 2);

        var diferenca = pedido.AlterarItem(Monitor(estoque: 5), 7, 500m);

        Assert.Equal(5, diferenca);
    }

    [Fact]
    public void PrecoComTresCasas_RecusaComValidacaoSemMudarItem()
    {
        var pedido = new Pedidos(10, []);
        pedido.AdicionarItem(Monitor(), 2);

        var erro = Assert.Throws<DomainException>(() => pedido.AlterarItem(Monitor(), 2, 1.234m));

        Assert.Equal(TipoErro.Validacao, erro.Tipo);
        Assert.Equal(500m, pedido.Itens.Single().PrecoUnitario);
        Assert.Equal(1000m, pedido.ValorTotal);
    }

    [Fact]
    public void MudarPreco_AtualizaTotal()
    {
        var pedido = new Pedidos(10, []);
        pedido.AdicionarItem(Monitor(), 2);

        pedido.AlterarItem(Monitor(), 2, 15m);

        Assert.Equal(15m, pedido.Itens.Single().PrecoUnitario);
        Assert.Equal(30m, pedido.ValorTotal);
    }

    [Fact]
    public void PrecoQueEstouraOLimiteDoSubtotal_RecusaComConflito()
    {
        var pedido = new Pedidos(10, []);
        pedido.AdicionarItem(Monitor(), 1);

        var erro = Assert.Throws<DomainException>(() => pedido.AlterarItem(Monitor(), 2, Limites.ValorMaximo));

        Assert.Equal("Subtotal", erro.Campo);
        Assert.Equal(500m, pedido.ValorTotal);
    }

    [Fact]
    public void AlterarItemInexistente_RecusaComNaoEncontrado()
    {
        var pedido = new Pedidos(10, []);
        pedido.AdicionarItem(Monitor(), 1);

        var erro = Assert.Throws<DomainException>(() => pedido.AlterarItem(Teclado(), 1, 100m));

        Assert.Equal(TipoErro.NaoEncontrado, erro.Tipo);
        Assert.Equal("Item não encontrado no pedido.", erro.Message);
    }

    [Fact]
    public void RemoverItem_DevolveQuantidadeERecalculaTotal()
    {
        var pedido = new Pedidos(10, []);
        pedido.AdicionarItem(Monitor(), 2);
        pedido.AdicionarItem(Teclado(), 1);

        var devolvida = pedido.RemoverItem(1);

        Assert.Equal(2, devolvida);
        Assert.Equal(100m, pedido.ValorTotal);
        Assert.Single(pedido.Itens);
    }

    [Fact]
    public void RemoverUltimoItem_TotalVoltaAZero()
    {
        var pedido = new Pedidos(10, []);
        pedido.AdicionarItem(Monitor(), 2);

        pedido.RemoverItem(1);

        Assert.Empty(pedido.Itens);
        Assert.Equal(0m, pedido.ValorTotal);
    }

    [Fact]
    public void RemoverItemInexistente_RecusaComNaoEncontrado()
    {
        var pedido = new Pedidos(10, []);

        var erro = Assert.Throws<DomainException>(() => pedido.RemoverItem(99));

        Assert.Equal(TipoErro.NaoEncontrado, erro.Tipo);
        Assert.Equal("Item não encontrado no pedido.", erro.Message);
    }

    [Fact]
    public void RemoverDuasVezes_SegundaRecusaComNaoEncontrado()
    {
        var pedido = new Pedidos(10, []);
        pedido.AdicionarItem(Monitor(), 2);
        pedido.RemoverItem(1);

        Assert.Throws<DomainException>(() => pedido.RemoverItem(1));
    }
}
