using Vendas.Api.Errors;

namespace Vendas.Api.Models;

// CNPJ alfanumérico (2026) ou numérico: o valor de cada caractere é ASCII - 48 no cálculo dos dígitos.
public static class Cnpj
{
    private static readonly int[] Pesos1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    private static readonly int[] Pesos2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

    public static string Normalizar(string cnpj) =>
        new(cnpj.Where(c => !char.IsWhiteSpace(c) && c is not ('.' or '/' or '-')).Select(char.ToUpperInvariant).ToArray());

    public static string NormalizarOuErro(string cnpj) =>
        Validar(cnpj) ? Normalizar(cnpj) : throw new DomainException(TipoErro.Validacao, "CNPJ inválido.");

    public static bool Validar(string cnpj)
    {
        var n = Normalizar(cnpj);
        if (n.Length != 14 || n.Any(c => !(char.IsAsciiDigit(c) || char.IsAsciiLetterUpper(c))))
            return false;
        if (n.Distinct().Count() == 1)
            return false;

        return Digito(n, Pesos1) == n[12] - '0' && Digito(n, Pesos2) == n[13] - '0';
    }

    private static int Digito(string n, int[] pesos)
    {
        var soma = 0;
        for (var i = 0; i < pesos.Length; i++)
            soma += (n[i] - 48) * pesos[i];

        var resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    }
}
