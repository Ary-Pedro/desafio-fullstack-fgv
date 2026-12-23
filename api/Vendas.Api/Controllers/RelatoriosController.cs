using Microsoft.AspNetCore.Mvc;
using Vendas.Api.Dtos;
using Vendas.Api.Errors;
using Vendas.Api.Services;

namespace Vendas.Api.Controllers;

[ApiController]
[Route("api/relatorios/vendas-diarias")]
public class RelatoriosController(IRelatorioVendasService servico) : ControllerBase
{
    [HttpPost]
    [Tags("Resumo de vendas")]
    [EndpointSummary("Gerar resumo de vendas")]
    [EndpointDescription("Recalcula as vendas por dia e produto do período (dia de Brasília). Rodar de novo refaz o mesmo resultado.")]
    [ProducesResponseType<ResumoVendasResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Gerar(
        [FromQuery][ModelBinder(typeof(DataDoFiltroBinder))] DateOnly? dataInicio,
        [FromQuery][ModelBinder(typeof(DataDoFiltroBinder))] DateOnly? dataFim,
        CancellationToken ct = default) =>
        Ok(await servico.GerarAsync(Obrigatoria(dataInicio, "Data inicial"), Obrigatoria(dataFim, "Data final"), ct));

    [HttpGet]
    [Tags("Resumo de vendas")]
    [EndpointSummary("Consultar resumo de vendas")]
    [EndpointDescription("Vendas por dia e produto do período, ordenadas por data e nome. Período sem vendas volta lista vazia.")]
    [ProducesResponseType<IReadOnlyList<VendaDiariaResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Listar(
        [FromQuery][ModelBinder(typeof(DataDoFiltroBinder))] DateOnly? dataInicio,
        [FromQuery][ModelBinder(typeof(DataDoFiltroBinder))] DateOnly? dataFim,
        CancellationToken ct = default) =>
        Ok(await servico.ListarAsync(Obrigatoria(dataInicio, "Data inicial"), Obrigatoria(dataFim, "Data final"), ct));

    // Checado aqui e não por [Required]: o atributo gera um erro de ModelState sem nome de campo.
    private static DateOnly Obrigatoria(DateOnly? data, string campo) =>
        data ?? throw new DomainException(TipoErro.Validacao, $"{campo} é obrigatória.");
}
