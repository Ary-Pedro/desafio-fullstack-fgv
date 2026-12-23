using System.ComponentModel;
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Vendas.Api.Dtos;
using Vendas.Api.Models;
using Vendas.Api.Services;

namespace Vendas.Api.Controllers;

[ApiController]
[Route("api/clientes")]
public class ClientesController(IClienteService servico) : ControllerBase
{
    [HttpGet]
    [Tags("Clientes")]
    [EndpointSummary("Listar clientes")]
    [EndpointDescription("Busca opcional por nome ou CNPJ, ignorando maiúsculas e acentos. Ordem: nome. Com paginação.")]
    [ProducesResponseType<PaginaResponse<ClienteResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Listar(
        [FromQuery][StringLength(Limites.BuscaTamanho, ErrorMessage = Limites.MensagemBusca)] string? busca,
        [FromQuery][Range(1, Limites.PaginaMaxima, ErrorMessage = Limites.MensagemPagina)] int page = 1,
        [FromQuery][Range(1, Limites.TamanhoPaginaMaximo, ErrorMessage = Limites.MensagemTamanhoPagina)] int pageSize = 20,
        CancellationToken ct = default) =>
        Ok(await servico.ListarAsync(busca, page, pageSize, ct));

    [HttpGet("{id}")]
    [Tags("Clientes")]
    [EndpointSummary("Ver um cliente")]
    [EndpointDescription("CNPJ, nome, e-mail e data de cadastro.")]
    [ProducesResponseType<ClienteResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Obter([Description("Código do cliente")] int id, CancellationToken ct = default) =>
        Ok(await servico.ObterAsync(id, ct));

    [HttpPost]
    [Tags("Clientes")]
    [EndpointSummary("Cadastrar cliente")]
    [EndpointDescription("CNPJ com ou sem máscara. Um CNPJ já cadastrado volta 409.")]
    [ProducesResponseType<ClienteResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Criar([FromBody] CriarClienteRequest request, CancellationToken ct = default)
    {
        var cliente = await servico.CriarAsync(request, ct);
        return CreatedAtAction(nameof(Obter), new { id = cliente.CodCliente }, cliente);
    }
}
