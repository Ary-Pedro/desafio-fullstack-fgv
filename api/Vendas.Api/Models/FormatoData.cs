using System.Globalization;

namespace Vendas.Api.Models;

// Formatos de data que a API aceita. O brasileiro também é usado na resposta do resumo de vendas.
public static class FormatoData
{
    public const string Brasil = "dd/MM/yyyy";
    public const string Mensagem = "Data inválida. Use dd/mm/aaaa ou aaaa-mm-dd.";

    private static readonly string[] Aceitos = [Brasil, "yyyy-MM-dd"];

    public static bool Tentar(string? texto, out DateOnly data) =>
        DateOnly.TryParseExact(texto, Aceitos, CultureInfo.InvariantCulture, DateTimeStyles.None, out data);
}
