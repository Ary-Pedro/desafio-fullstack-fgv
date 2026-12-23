using Vendas.Api.Models;
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Vendas.Api.Dtos;
using Vendas.Api.Services;

namespace Vendas.Api.Controllers;

[ApiController]
[Route("api/pedidos")]
public class PedidosController(IPedidoService pedidos, IItemPedidoService itens) : ControllerBase
{
    [HttpPost]
    [ProducesResponseType<PedidoResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Criar([FromBody] CriarPedidoRequest request, CancellationToken ct = default)
    {
        var pedido = await pedidos.CriarAsync(request, ct);
        return CreatedAtAction(nameof(Obter), new { id = pedido.CodPedido }, pedido);
    }

    [HttpGet]
    [ProducesResponseType<PaginaResponse<PedidoResumoResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Listar(
        [FromQuery] DateOnly? dataInicio,
        [FromQuery] DateOnly? dataFim,
        [FromQuery] int? codCliente,
        [FromQuery][Range(1, Limites.PaginaMaxima, ErrorMessage = Limites.MensagemPagina)] int page = 1,
        [FromQuery][Range(1, Limites.TamanhoPaginaMaximo, ErrorMessage = Limites.MensagemTamanhoPagina)] int pageSize = 20,
        CancellationToken ct = default) =>
        Ok(await pedidos.ListarAsync(dataInicio, dataFim, codCliente, page, pageSize, ct));

    [HttpGet("{id}", Name = nameof(Obter))]
    [ProducesResponseType<PedidoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Obter(int id, CancellationToken ct = default) =>
        Ok(await pedidos.ObterAsync(id, ct));

    [HttpPost("{id}/itens")]
    [ProducesResponseType<PedidoResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> AdicionarItem(int id, [FromBody] AdicionarItemRequest request, CancellationToken ct = default) =>
        StatusCode(StatusCodes.Status201Created, await itens.AdicionarAsync(id, request, ct));

    [HttpPut("{id}/itens/{codProduto}")]
    [ProducesResponseType<PedidoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> AlterarItem(int id, int codProduto, [FromBody] AlterarItemRequest request, CancellationToken ct = default) =>
        Ok(await itens.AlterarAsync(id, codProduto, request, ct));

    [HttpDelete("{id}/itens/{codProduto}")]
    [ProducesResponseType<PedidoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> RemoverItem(int id, int codProduto, CancellationToken ct = default) =>
        Ok(await itens.RemoverAsync(id, codProduto, ct));
}
