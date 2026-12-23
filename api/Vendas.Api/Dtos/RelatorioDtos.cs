using System.Text.Json.Serialization;

namespace Vendas.Api.Dtos;

public record ResumoVendasResponse(int Linhas);

public record VendaDiariaResponse([property: JsonConverter(typeof(DataBrasilJsonConverter))] DateOnly Data, int CodProduto, string NomeProduto, int Quantidade, decimal Valor);
