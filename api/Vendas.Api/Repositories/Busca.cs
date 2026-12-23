namespace Vendas.Api.Repositories;

// Prepara o texto digitado na busca, do mesmo jeito para clientes e produtos.
public static class Busca
{
    // Tira os espaços das pontas. Se não sobrar nada, devolve null, que significa sem filtro.
    public static string? Termo(string? busca) =>
        string.IsNullOrWhiteSpace(busca) ? null : busca.Trim();

    // %, _ e [ têm função especial no LIKE do SQL. Com a barra na frente, são buscados como texto comum.
    public static string Padrao(string termo) =>
        "%" + termo.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_").Replace("[", "\\[") + "%";
}
