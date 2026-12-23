using Microsoft.AspNetCore.Mvc;
using Vendas.Api.Dtos;
using Vendas.Api.Services;

namespace Vendas.Api.Controllers;

[ApiController]
[Route("api/produtos")]
public class ProdutosController(IProdutoService servico) : ControllerBase
{
    [HttpGet]
    [Tags("Produtos")]
    [EndpointSummary("Listar produtos")]
    [EndpointDescription("Todos os produtos com o estoque atual.")]
    [ProducesResponseType<IReadOnlyList<ProdutoResponse>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Listar(CancellationToken ct = default) =>
        Ok(await servico.ListarAsync(ct));

    [HttpPost]
    [Tags("Produtos")]
    [EndpointSummary("Cadastrar produto")]
    [EndpointDescription("Preço de 0,01 a 9.999.999,99 e estoque de 0 a 1.000.000.")]
    [ProducesResponseType<ProdutoResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Criar([FromBody] CriarProdutoRequest request, CancellationToken ct = default) =>
        StatusCode(StatusCodes.Status201Created, await servico.CriarAsync(request, ct));
}
