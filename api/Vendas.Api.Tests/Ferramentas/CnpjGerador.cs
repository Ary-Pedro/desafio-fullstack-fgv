namespace Vendas.Api.Tests;

// Gera CNPJs válidos para os testes.
// A conta dos dígitos feita pela API é conferida com CNPJs fixos nos testes unitários, e não com este gerador.
public static class CnpjGerador
{
    private static readonly int[] Pesos1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    private static readonly int[] Pesos2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    private static long _sequencia = 100_000_000_000L;

    // Recebe os 12 primeiros caracteres e completa com os dois dígitos verificadores.
    public static string Completar(string base12)
    {
        var dv1 = Digito(base12, Pesos1);
        var dv2 = Digito(base12 + dv1, Pesos2);
        return base12 + dv1 + dv2;
    }

    // CNPJ só com números, diferente a cada chamada.
    public static string Proximo()
    {
        var n = Interlocked.Increment(ref _sequencia);
        return Completar((n % 900_000_000_000L + 100_000_000_000L).ToString("D12"));
    }

    private static int Digito(string s, int[] pesos)
    {
        var soma = 0;
        for (var i = 0; i < pesos.Length; i++)
            soma += (s[i] - 48) * pesos[i];
        var resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    }
}
