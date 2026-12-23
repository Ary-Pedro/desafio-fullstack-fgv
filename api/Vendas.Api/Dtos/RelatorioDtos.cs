namespace Vendas.Api.Dtos;

public record ResumoVendasResponse(int Linhas);

public record VendaDiariaResponse(DateOnly Data, int CodProduto, string NomeProduto, int Quantidade, decimal Valor);
