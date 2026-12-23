using Microsoft.AspNetCore.Mvc;
using Vendas.Api.Dtos;
using Vendas.Api.Services;

namespace Vendas.Api.Controllers;

[ApiController]
[Route("api/clientes")]
public class ClientesController(IClienteService servico) : ControllerBase
{
    [HttpGet]
    [Tags("Clientes")]
    [EndpointSummary("Listar clientes")]
    [EndpointDescription("Todos os clientes cadastrados.")]
    [ProducesResponseType<IReadOnlyList<ClienteResponse>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Listar(CancellationToken ct = default) =>
        Ok(await servico.ListarAsync(ct));

    [HttpPost]
    [Tags("Clientes")]
    [EndpointSummary("Cadastrar cliente")]
    [EndpointDescription("CNPJ com ou sem máscara. Um CNPJ já cadastrado volta 409.")]
    [ProducesResponseType<ClienteResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Criar([FromBody] CriarClienteRequest request, CancellationToken ct = default) =>
        StatusCode(StatusCodes.Status201Created, await servico.CriarAsync(request, ct));
}
