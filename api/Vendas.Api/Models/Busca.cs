namespace Vendas.Api.Models;

public static class Busca
{
    // Termo sem espaços nas pontas; vazio vira null, ou seja, sem filtro.
    public static string? Termo(string? busca) =>
        string.IsNullOrWhiteSpace(busca) ? null : busca.Trim();

    // Para LIKE ... ESCAPE '\': %, _ e [ digitados pelo usuário valem como texto.
    public static string Padrao(string termo) =>
        "%" + termo.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_").Replace("[", "\\[") + "%";
}
