using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Http;
using Microsoft.Data.SqlClient;

namespace Vendas.Api.Errors;

// Transforma cada exceção na resposta de erro que a API devolve, com status e mensagem.
// O erro 500 é gravado no log aqui, porque o .NET 10 não grava as exceções tratadas por esta classe.
public class ErrosHandler(ILogger<ErrosHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        // A pessoa saiu da tela ou mudou a busca, e o navegador cancelou a requisição.
        // Ninguém vai ler a resposta e nada deu errado, então não monta mensagem nem grava erro no log.
        if (httpContext.RequestAborted.IsCancellationRequested)
        {
            httpContext.Response.StatusCode = StatusCodes.Status499ClientClosedRequest;
            return true;
        }

        var (status, mensagem) = exception switch
        {
            DomainException d => (d.Tipo switch
            {
                TipoErro.Validacao => StatusCodes.Status400BadRequest,
                TipoErro.NaoEncontrado => StatusCodes.Status404NotFound,
                _ => StatusCodes.Status409Conflict,
            }, d.Message),
            // 1205 é deadlock: duas transações ficaram esperando uma pela outra, e o SQL Server cancelou esta.
            // Nada foi gravado, então dá para tentar de novo.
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
