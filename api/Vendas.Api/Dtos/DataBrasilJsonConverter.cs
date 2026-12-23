using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;
using Vendas.Api.Models;

namespace Vendas.Api.Dtos;

// Escreve a data como dd/mm/aaaa.
public class DataBrasilJsonConverter : JsonConverter<DateOnly>
{
    public override DateOnly Read(ref Utf8JsonReader leitor, Type tipo, JsonSerializerOptions opcoes) =>
        FormatoData.Tentar(leitor.GetString(), out var data) ? data : throw new JsonException(FormatoData.Mensagem);

    public override void Write(Utf8JsonWriter escritor, DateOnly valor, JsonSerializerOptions opcoes) =>
        escritor.WriteStringValue(valor.ToString(FormatoData.Brasil, CultureInfo.InvariantCulture));
}
