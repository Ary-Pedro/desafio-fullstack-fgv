using Microsoft.AspNetCore.Mvc.ModelBinding;

namespace Vendas.Api.Errors;

// Traduz os erros de leitura do ASP.NET (JSON inválido, tipo errado, campo ausente) em mensagens
// em português, sem nome de tipo nem caminho interno.
public static class ErrosDeEntrada
{
    // Chave que o ASP.NET usa quando o corpo inteiro falta (o parâmetro [FromBody] não é nulável).
    private const string ChaveCorpo = "request";

    // Mensagem de corpo ausente. Program.cs a registra no ASP.NET para ser reconhecida aqui.
    public const string MensagemCorpoVazio = "Envie o corpo do pedido em JSON.";

    public static string NomeDoCampo(string chave)
    {
        // Erros de JSON vêm como caminho ("$.preco"); o nome do campo é o que o cliente enviou.
        var nome = chave.StartsWith("$.", StringComparison.Ordinal) ? chave[2..] : chave;
        return nome.Length == 0 ? nome : char.ToLowerInvariant(nome[0]) + nome[1..];
    }

    public static string Mensagem(string chave, ModelError erro)
    {
        // Chave vazia é o corpo inteiro: ou está vazio, ou o JSON não lê. A mensagem do ASP.NET
        // para JSON quebrado é técnica, então só o corpo vazio aproveita a própria mensagem.
        if (chave == "")
            return erro.ErrorMessage == MensagemCorpoVazio ? MensagemCorpoVazio : "O corpo do pedido não é um JSON válido.";
        if (chave == ChaveCorpo)
            return MensagemCorpoVazio;

        // Os de atributo já vêm em português.
        if (!chave.StartsWith("$.", StringComparison.Ordinal))
            return string.IsNullOrEmpty(erro.ErrorMessage) ? $"Valor inválido no campo {NomeDoCampo(chave)}." : erro.ErrorMessage;

        // Tipo errado chega com "could not be converted"; qualquer outra falha no JSON é sintaxe quebrada.
        if (!erro.ErrorMessage.Contains("could not be converted", StringComparison.Ordinal))
            return "O corpo do pedido não é um JSON válido.";

        var campo = NomeDoCampo(chave);
        return campo == "cnpj" ? "Envie o CNPJ como texto, entre aspas." : $"Valor inválido no campo {campo}.";
    }

    public static ModelStateDictionary Traduzir(ModelStateDictionary estado)
    {
        // Quando há erro de campo, o corpo ausente é consequência dele e não deve aparecer junto.
        var temCampo = estado.Any(e => e.Key != ChaveCorpo && e.Value!.Errors.Count > 0);
        var traduzido = new ModelStateDictionary();
        foreach (var (chave, entrada) in estado)
        {
            if (chave == ChaveCorpo && temCampo)
                continue;

            var nome = NomeDoCampo(chave);
            if (nome is "" or ChaveCorpo)
                nome = "corpo";

            foreach (var erro in entrada.Errors)
                traduzido.AddModelError(nome, Mensagem(chave, erro));
        }
        return traduzido;
    }
}
