using Microsoft.AspNetCore.Mvc.ModelBinding;

namespace Vendas.Api.Errors;

// Troca as mensagens do ASP.NET para JSON inválido, tipo errado e campo ausente por mensagens em português.
// As originais vêm em inglês e mostram nomes internos do código.
public static class ErrosDeEntrada
{
    // Quando a requisição chega sem corpo, o ASP.NET registra o erro com o nome do parâmetro do Controller, que é este.
    private const string ChaveCorpo = "request";

    // É pública porque TratamentoDeErros também usa esta mensagem ao configurar o ASP.NET.
    public const string MensagemCorpoVazio = "Envie o corpo da requisição em JSON.";
    private const string MensagemJsonInvalido = "O corpo da requisição não é um JSON válido.";

    private static readonly HashSet<string> CamposNumericos = ["preco", "precoUnitario", "quantidade", "estoque"];

    public static bool EhCampoNumerico(string chave) => CamposNumericos.Contains(NomeDoCampo(chave));

    // O ASP.NET usa chave vazia ou "$" quando o erro está no corpo inteiro, e não em um campo.
    private static bool EhCorpo(string chave) => chave is "" or "$";

    // O ASP.NET não informa um código para tipo errado. O jeito de reconhecer é este trecho da mensagem em inglês.
    private static bool EhTipoErrado(ModelError erro) => erro.ErrorMessage.Contains("could not be converted", StringComparison.Ordinal);

    public static string NomeDoCampo(string chave)
    {
        // Em erro de JSON, a chave vem como "$.preco". Aqui fica só "preco".
        var nome = chave.StartsWith("$.", StringComparison.Ordinal) ? chave[2..] : chave;
        return nome.Length == 0 ? nome : char.ToLowerInvariant(nome[0]) + nome[1..];
    }

    public static string Mensagem(string chave, ModelError erro)
    {
        if (chave == ChaveCorpo || erro.ErrorMessage == MensagemCorpoVazio)
            return MensagemCorpoVazio;
        if (EhCorpo(chave))
            return EhTipoErrado(erro) ? "O corpo da requisição deve ser um objeto JSON." : MensagemJsonInvalido;

        // Os erros dos atributos dos DTOs já vêm em português.
        // Sem mensagem, o valor não pôde ser lido, como uma letra no lugar de um número.
        if (!chave.StartsWith("$.", StringComparison.Ordinal))
            return string.IsNullOrEmpty(erro.ErrorMessage) ? $"Valor inválido no campo {NomeDoCampo(chave)}." : erro.ErrorMessage;

        if (!EhTipoErrado(erro))
            return MensagemJsonInvalido;

        var campo = NomeDoCampo(chave);
        return campo == "cnpj" ? "Envie o CNPJ como texto, entre aspas." : $"Valor inválido no campo {campo}.";
    }

    public static ModelStateDictionary Traduzir(ModelStateDictionary estado)
    {
        // Quando um campo não pode ser lido, o ASP.NET também acusa corpo ausente. Esse segundo erro só confunde, então é retirado.
        var temCampo = estado.Any(e => e.Key != ChaveCorpo && e.Value!.Errors.Count > 0);
        var traduzido = new ModelStateDictionary();
        foreach (var (chave, entrada) in estado)
        {
            if (chave == ChaveCorpo && temCampo)
                continue;

            var nome = NomeDoCampo(chave);
            if (EhCorpo(nome) || nome == ChaveCorpo)
                nome = "corpo";

            foreach (var erro in entrada.Errors)
                traduzido.AddModelError(nome, Mensagem(chave, erro));
        }
        return traduzido;
    }
}
