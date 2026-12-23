using Microsoft.AspNetCore.Mvc;
using Vendas.Api.Dtos;
using Vendas.Api.Services;

namespace Vendas.Api.Controllers;

[ApiController]
[Route("api/produtos")]
public class ProdutosController(IProdutoService servico) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<ProdutoResponse>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Listar(CancellationToken ct = default) =>
        Ok(await servico.ListarAsync(ct));

    [HttpPost]
    [ProducesResponseType<ProdutoResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Criar([FromBody] CriarProdutoRequest request, CancellationToken ct = default) =>
        StatusCode(StatusCodes.Status201Created, await servico.CriarAsync(request, ct));
}
