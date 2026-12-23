using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Http;
using Microsoft.Data.SqlClient;

namespace Vendas.Api.Errors;

// Converte exceções em ProblemDetails. O .NET 10 não registra exceção tratada, então o 500 é logado aqui.
public class ErrosHandler(ILogger<ErrosHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        var (status, mensagem) = exception switch
        {
            DomainException d => (d.Tipo switch
            {
                TipoErro.Validacao => StatusCodes.Status400BadRequest,
                TipoErro.NaoEncontrado => StatusCodes.Status404NotFound,
                _ => StatusCodes.Status409Conflict,
            }, d.Message),
            SqlException { Number: 1205 } => (StatusCodes.Status409Conflict, "Conflito com outra operação. Tente novamente."),
            _ => (StatusCodes.Status500InternalServerError, "Erro interno."),
        };

        if (status == StatusCodes.Status500InternalServerError)
            logger.LogError(exception, "Erro não tratado.");
        if (exception is DomainException { Campo: not null } limitado)
            logger.LogWarning("Valor recusado por limite. Rota {Rota}, campo {Campo}, limite {Limite}.",
                httpContext.Request.Path, limitado.Campo, limitado.Limite);

        await Results.Problem(detail: mensagem, statusCode: status).ExecuteAsync(httpContext);
        return true;
    }
}
