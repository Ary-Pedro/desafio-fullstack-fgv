namespace Vendas.Api.Models;

public record ItemVenda(DateTimeOffset DataPedido, int CodProduto, int Quantidade, decimal PrecoUnitario);

public record VendaDiaria(DateOnly Data, int CodProduto, int Quantidade, decimal Valor);

// Transforma itens de pedido em venda por dia de Brasília e produto. Não acessa o banco.
public static class EtlVendas
{
    public static IReadOnlyList<VendaDiaria> Agregar(IEnumerable<ItemVenda> itens) =>
        itens.GroupBy(i => (Dia: PeriodoBrasilia.Dia(i.DataPedido), i.CodProduto))
            .Select(g => new VendaDiaria(g.Key.Dia, g.Key.CodProduto,
                g.Sum(i => i.Quantidade), g.Sum(i => i.Quantidade * i.PrecoUnitario)))
            .OrderBy(v => v.Data).ThenBy(v => v.CodProduto)
            .ToList();
}
