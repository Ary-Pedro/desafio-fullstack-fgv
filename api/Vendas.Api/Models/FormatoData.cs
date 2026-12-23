using System.Globalization;

namespace Vendas.Api.Models;

// Formatos de data que a API aceita nos filtros. As respostas usam sempre aaaa-mm-dd.
public static class FormatoData
{
    public const string Mensagem = "Data inválida. Use dd/mm/aaaa ou aaaa-mm-dd.";

    private static readonly string[] Aceitos = ["dd/MM/yyyy", "yyyy-MM-dd"];

    public static bool Tentar(string? texto, out DateOnly data) =>
        DateOnly.TryParseExact(texto, Aceitos, CultureInfo.InvariantCulture, DateTimeStyles.None, out data);
}
