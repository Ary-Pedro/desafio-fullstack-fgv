using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Infrastructure;

namespace Vendas.Api.Errors;

// Configura a API para responder todos os erros no mesmo formato (ProblemDetails) e em português.
public static class TratamentoDeErros
{
    public static IServiceCollection AddTratamentoDeErros(this IServiceCollection servicos)
    {
        servicos.AddProblemDetails(o => o.CustomizeProblemDetails = c =>
            c.ProblemDetails.Title = Titulo(c.ProblemDetails.Status) ?? c.ProblemDetails.Title);
        servicos.AddExceptionHandler<ErrosHandler>();
        servicos.Configure<MvcOptions>(o =>
        {
            var mensagens = o.ModelBindingMessageProvider;
            mensagens.SetMissingRequestBodyRequiredValueAccessor(() => ErrosDeEntrada.MensagemCorpoVazio);
            // Devolve texto vazio porque o ASP.NET não informa aqui o nome do campo.
            // Depois, ErrosDeEntrada escreve a mensagem já com o nome.
            mensagens.SetNonPropertyAttemptedValueIsInvalidAccessor(_ => "");
            mensagens.SetValueMustNotBeNullAccessor(_ => "");
        });
        return servicos.Configure<ApiBehaviorOptions>(o => o.InvalidModelStateResponseFactory = EntradaInvalida);
    }

    private static BadRequestObjectResult EntradaInvalida(ActionContext contexto)
    {
        var servicos = contexto.HttpContext.RequestServices;
        var logger = servicos.GetRequiredService<ILogger<ErrosHandler>>();
        foreach (var (chave, entrada) in contexto.ModelState.Where(e => ErrosDeEntrada.EhCampoNumerico(e.Key)))
            foreach (var erro in entrada!.Errors)
                logger.LogWarning("Valor recusado. Rota {Rota}, campo {Campo}: {Motivo}.",
                    contexto.HttpContext.Request.Path, ErrosDeEntrada.NomeDoCampo(chave), ErrosDeEntrada.Mensagem(chave, erro));

        return new BadRequestObjectResult(servicos.GetRequiredService<ProblemDetailsFactory>()
            .CreateValidationProblemDetails(contexto.HttpContext, ErrosDeEntrada.Traduzir(contexto.ModelState)));
    }

    private static string? Titulo(int? status) => status switch
    {
        StatusCodes.Status400BadRequest => "Dados inválidos",
        StatusCodes.Status404NotFound => "Não encontrado",
        StatusCodes.Status405MethodNotAllowed => "Método não permitido",
        StatusCodes.Status409Conflict => "Conflito",
        StatusCodes.Status415UnsupportedMediaType => "Formato não aceito: envie JSON",
        StatusCodes.Status500InternalServerError => "Erro interno",
        _ => null,
    };
}
