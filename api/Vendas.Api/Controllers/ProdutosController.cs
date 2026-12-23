using System.ComponentModel;
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Vendas.Api.Dtos;
using Vendas.Api.Models;
using Vendas.Api.Services;

namespace Vendas.Api.Controllers;

[ApiController]
[Route("api/produtos")]
public class ProdutosController(IProdutoService servico) : ControllerBase
{
    [HttpGet]
    [Tags("Produtos")]
    [EndpointSummary("Listar produtos")]
    [EndpointDescription("Busca opcional por nome, ignorando maiúsculas e acentos. Ordem: nome. Com paginação e estoque atual.")]
    [ProducesResponseType<PaginaResponse<ProdutoResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Listar(
        [FromQuery][StringLength(Limites.BuscaTamanho, ErrorMessage = Limites.MensagemBusca)] string? busca,
        [FromQuery][Range(1, Limites.PaginaMaxima, ErrorMessage = Limites.MensagemPagina)] int page = 1,
        [FromQuery][Range(1, Limites.TamanhoPaginaMaximo, ErrorMessage = Limites.MensagemTamanhoPagina)] int pageSize = 20,
        CancellationToken ct = default) =>
        Ok(await servico.ListarAsync(busca, page, pageSize, ct));

    [HttpGet("{id}")]
    [Tags("Produtos")]
    [EndpointSummary("Ver um produto")]
    [EndpointDescription("Nome, preço e estoque atual.")]
    [ProducesResponseType<ProdutoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Obter([Description("Código do produto")] int id, CancellationToken ct = default) =>
        Ok(await servico.ObterAsync(id, ct));

    [HttpPost]
    [Tags("Produtos")]
    [EndpointSummary("Cadastrar produto")]
    [EndpointDescription("Preço de 0,01 a 9.999.999,99 e estoque de 0 a 1.000.000.")]
    [ProducesResponseType<ProdutoResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Criar([FromBody] CriarProdutoRequest request, CancellationToken ct = default)
    {
        var produto = await servico.CriarAsync(request, ct);
        return CreatedAtAction(nameof(Obter), new { id = produto.CodProduto }, produto);
    }

    [HttpPost("{id}/estoque")]
    [Tags("Produtos")]
    [EndpointSummary("Registrar entrada de estoque")]
    [EndpointDescription("Soma a quantidade ao estoque. Passar de 1.000.000 unidades volta 409.")]
    [ProducesResponseType<ProdutoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> EntradaEstoque([Description("Código do produto")] int id, [FromBody] EntradaEstoqueRequest request, CancellationToken ct = default) =>
        Ok(await servico.EntradaEstoqueAsync(id, request, ct));
}
