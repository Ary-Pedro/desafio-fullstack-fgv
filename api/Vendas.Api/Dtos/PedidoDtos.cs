using System.ComponentModel.DataAnnotations;

namespace Vendas.Api.Dtos;

public record CriarPedidoRequest(
    [Required(ErrorMessage = "CNPJ é obrigatório.")]
    [StringLength(18, ErrorMessage = "CNPJ deve ter até 18 caracteres.")]
    string Cnpj);

public record PedidoResumoResponse(int CodPedido, string NomeCliente, string Cnpj, DateTimeOffset DataPedido, decimal ValorTotal);

public record ItemResponse(int CodProduto, string NomeProduto, int Quantidade, decimal PrecoUnitario, decimal Subtotal);

public record PedidoResponse(int CodPedido, ClienteResponse Cliente, DateTimeOffset DataPedido, decimal ValorTotal, IReadOnlyList<ItemResponse> Itens);

public record PaginaResponse<T>(IReadOnlyList<T> Itens, int Total, int Page, int PageSize);

public record AdicionarItemRequest(
    [Range(1, int.MaxValue, ErrorMessage = "Produto inválido.")]
    int CodProduto,
    [Range(1, 100000, ErrorMessage = "Quantidade deve estar entre 1 e 100.000.")]
    int Quantidade);

public record AlterarItemRequest(
    [Range(1, 100000, ErrorMessage = "Quantidade deve estar entre 1 e 100.000.")]
    int Quantidade,
    [Range(typeof(decimal), "0.01", "9999999.99", ParseLimitsInInvariantCulture = true, ErrorMessage = "Preço deve estar entre 0,01 e 9.999.999,99.")]
    decimal PrecoUnitario);
