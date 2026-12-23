using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using Vendas.Api.Errors;

namespace Vendas.Api.Tests.Unitarios;

public class ErrosHandlerTests
{
    private static async Task<(bool Tratado, int Status, string Corpo)> Tratar(Exception excecao)
    {
        var servicos = new ServiceCollection().AddProblemDetails().AddLogging().BuildServiceProvider();
        var contexto = new DefaultHttpContext { RequestServices = servicos };
        contexto.Request.Path = "/api/teste";
        contexto.Response.Body = new MemoryStream();

        var tratado = await new ErrosHandler(NullLogger<ErrosHandler>.Instance)
            .TryHandleAsync(contexto, excecao, CancellationToken.None);

        contexto.Response.Body.Position = 0;
        return (tratado, contexto.Response.StatusCode, Encoding.UTF8.GetString(((MemoryStream)contexto.Response.Body).ToArray()));
    }

    [Theory]
    [InlineData(TipoErro.Validacao, 400)]
    [InlineData(TipoErro.NaoEncontrado, 404)]
    [InlineData(TipoErro.Conflito, 409)]
    public async Task DominioMapeiaTipoParaStatus(TipoErro tipo, int statusEsperado)
    {
        var (tratado, status, corpo) = await Tratar(new DomainException(tipo, "Mensagem de teste."));

        Assert.True(tratado);
        Assert.Equal(statusEsperado, status);
        Assert.Equal("Mensagem de teste.", JsonDocument.Parse(corpo).RootElement.GetProperty("detail").GetString());
    }

    [Fact]
    public async Task DominioComCampoELimite_TambemTrataComoConflito()
    {
        var (_, status, _) = await Tratar(new DomainException(TipoErro.Conflito, "Estoque.", "Estoque", "5"));

        Assert.Equal(409, status);
    }

    [Fact]
    public async Task ErroInesperado_RetornaMensagemGenericaSemVazarDetalhe()
    {
        var (tratado, status, corpo) = await Tratar(new InvalidOperationException("senha-do-banco-123"));

        Assert.True(tratado);
        Assert.Equal(500, status);
        Assert.Equal("Erro interno.", JsonDocument.Parse(corpo).RootElement.GetProperty("detail").GetString());
        Assert.DoesNotContain("senha-do-banco-123", corpo);
    }

    [Fact]
    public async Task RequisicaoCanceladaPeloNavegador_NaoViraErroNoLog()
    {
        var log = new ColetorDeLog();
        var contexto = new DefaultHttpContext { RequestAborted = new CancellationToken(canceled: true) };

        var tratado = await new ErrosHandler(new LoggerFactory([log]).CreateLogger<ErrosHandler>())
            .TryHandleAsync(contexto, new InvalidOperationException("Operação cancelada."), CancellationToken.None);

        Assert.True(tratado);
        Assert.Equal(499, contexto.Response.StatusCode);
        Assert.Empty(log.Mensagens);
    }
}
