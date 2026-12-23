using Vendas.Api.Errors;

namespace Vendas.Api.Models;

// Aceita o CNPJ só com números e o alfanumérico, que existe desde 2026.
// Na conta dos dígitos, cada caractere vale o seu código ASCII menos o do "0": "0" vale 0 e "A" vale 17.
public static class Cnpj
{
    private static readonly int[] Pesos1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    private static readonly int[] Pesos2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

    // Tira a máscara e usa maiúsculas, para o mesmo CNPJ não ser cadastrado duas vezes escrito de jeitos diferentes.
    public static string Normalizar(string cnpj) =>
        new(cnpj.Where(c => !char.IsWhiteSpace(c) && c is not ('.' or '/' or '-')).Select(char.ToUpperInvariant).ToArray());

    public static string NormalizarOuErro(string cnpj) =>
        Validar(cnpj) ? Normalizar(cnpj) : throw new DomainException(TipoErro.Validacao, "CNPJ inválido.");

    public static bool Validar(string cnpj)
    {
        var n = Normalizar(cnpj);
        if (n.Length != 14 || n.Any(c => !(char.IsAsciiDigit(c) || char.IsAsciiLetterUpper(c))))
            return false;
        // Uma sequência repetida, como 00000000000000, pode passar na conta dos dígitos, mas não é um CNPJ.
        if (n.Distinct().Count() == 1)
            return false;

        return Digito(n, Pesos1) == n[12] - '0' && Digito(n, Pesos2) == n[13] - '0';
    }

    // Soma cada caractere vezes o seu peso e calcula o dígito pelo resto da divisão por 11.
    private static int Digito(string n, int[] pesos)
    {
        var soma = 0;
        for (var i = 0; i < pesos.Length; i++)
            soma += (n[i] - '0') * pesos[i];

        var resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    }
}
