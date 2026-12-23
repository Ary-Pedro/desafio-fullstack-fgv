namespace Vendas.Api.Tests;

// Gera CNPJs válidos para os testes. Os dígitos seguem a regra oficial (valor = ASCII - 48);
// os CNPJs de referência fixos nos testes unitários fazem de oráculo.
public static class CnpjGerador
{
    private static readonly int[] Pesos1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    private static readonly int[] Pesos2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    private static long _sequencia = 100_000_000_000L;

    // Base de 12 caracteres (dígitos ou letras maiúsculas) completada com os dois DVs.
    public static string Completar(string base12)
    {
        var dv1 = Digito(base12, Pesos1);
        var dv2 = Digito(base12 + dv1, Pesos2);
        return base12 + dv1 + dv2;
    }

    // CNPJ numérico inédito dentro do processo de teste.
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
