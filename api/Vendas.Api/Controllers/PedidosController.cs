using Vendas.Api.Models;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel;
using Microsoft.AspNetCore.Mvc;
using Vendas.Api.Dtos;
using Vendas.Api.Services;

namespace Vendas.Api.Controllers;

// As rotas de item devolvem o pedido inteiro, para a tela atualizar total e estoque sem outra consulta.
[ApiController]
[Route("api/pedidos")]
public class PedidosController(IPedidoService pedidos, IItemPedidoService itens) : ControllerBase
{
    [HttpPost]
    [Tags("Pedidos")]
    [EndpointSummary("Abrir pedido")]
    [EndpointDescription("Informe o CNPJ de um cliente já cadastrado. O pedido nasce sem itens.")]
    [ProducesResponseType<PedidoResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Criar([FromBody] CriarPedidoRequest request, CancellationToken ct = default)
    {
        var pedido = await pedidos.CriarAsync(request, ct);
        return CreatedAtAction(nameof(Obter), new { id = pedido.CodPedido }, pedido);
    }

    [HttpGet]
    [Tags("Pedidos")]
    [EndpointSummary("Consultar pedidos")]
    [EndpointDescription("Filtros opcionais por período (dd/mm/aaaa ou aaaa-mm-dd) e cliente, com paginação.")]
    [ProducesResponseType<PaginaResponse<PedidoResumoResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Listar(
        [FromQuery][ModelBinder(typeof(DataDoFiltroBinder))] DateOnly? dataInicio,
        [FromQuery][ModelBinder(typeof(DataDoFiltroBinder))] DateOnly? dataFim,
        [FromQuery] int? codCliente,
        [FromQuery][Range(1, Limites.PaginaMaxima, ErrorMessage = Limites.MensagemPagina)] int page = 1,
        [FromQuery][Range(1, Limites.TamanhoPaginaMaximo, ErrorMessage = Limites.MensagemTamanhoPagina)] int pageSize = 20,
        CancellationToken ct = default) =>
        Ok(await pedidos.ListarAsync(dataInicio, dataFim, codCliente, page, pageSize, ct));

    [HttpGet("{id}", Name = nameof(Obter))]
    [Tags("Pedidos")]
    [EndpointSummary("Ver um pedido")]
    [EndpointDescription("Cliente, itens e valor total.")]
    [ProducesResponseType<PedidoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Obter([Description("Código do pedido")] int id, CancellationToken ct = default) =>
        Ok(await pedidos.ObterAsync(id, ct));

    [HttpPost("{id}/itens")]
    [Tags("Itens do pedido")]
    [EndpointSummary("Incluir item")]
    [EndpointDescription("Baixa o estoque. Sem saldo suficiente volta 409.")]
    [ProducesResponseType<PedidoResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> AdicionarItem([Description("Código do pedido")] int id, [FromBody] AdicionarItemRequest request, CancellationToken ct = default) =>
        StatusCode(StatusCodes.Status201Created, await itens.AdicionarAsync(id, request, ct));

    [HttpPut("{id}/itens/{codProduto}")]
    [Tags("Itens do pedido")]
    [EndpointSummary("Alterar quantidade ou preço")]
    [EndpointDescription("O estoque acompanha a diferença e o total é recalculado.")]
    [ProducesResponseType<PedidoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> AlterarItem([Description("Código do pedido")] int id, [Description("Código do produto")] int codProduto, [FromBody] AlterarItemRequest request, CancellationToken ct = default) =>
        Ok(await itens.AlterarAsync(id, codProduto, request, ct));

    [HttpDelete("{id}/itens/{codProduto}")]
    [Tags("Itens do pedido")]
    [EndpointSummary("Remover item")]
    [EndpointDescription("A quantidade volta para o estoque.")]
    [ProducesResponseType<PedidoResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> RemoverItem([Description("Código do pedido")] int id, [Description("Código do produto")] int codProduto, CancellationToken ct = default) =>
        Ok(await itens.RemoverAsync(id, codProduto, ct));
}
