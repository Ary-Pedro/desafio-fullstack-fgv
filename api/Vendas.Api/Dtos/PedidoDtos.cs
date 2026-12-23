using System.ComponentModel.DataAnnotations;
using Vendas.Api.Models;

namespace Vendas.Api.Dtos;

public record CriarPedidoRequest(
    [Required(ErrorMessage = "CNPJ é obrigatório.")]
    [StringLength(Limites.CnpjTamanho, ErrorMessage = Limites.MensagemCnpjTamanho)]
    string Cnpj);

public record PedidoResumoResponse(int CodPedido, string NomeCliente, string Cnpj, DateTimeOffset DataPedido, decimal ValorTotal);

public record ItemResponse(int CodProduto, string NomeProduto, int Quantidade, decimal PrecoUnitario, decimal Subtotal, int Estoque);

public record PedidoResponse(int CodPedido, ClienteResponse Cliente, DateTimeOffset DataPedido, decimal ValorTotal, IReadOnlyList<ItemResponse> Itens);

public record PaginaResponse<T>(IReadOnlyList<T> Itens, int Total, int Page, int PageSize);

public record AdicionarItemRequest(
    [Range(1, int.MaxValue, ErrorMessage = "Produto inválido.")]
    int CodProduto,
    [Range(1, Limites.QuantidadeMaxima, ErrorMessage = Limites.MensagemQuantidade)]
    int Quantidade);

public record AlterarItemRequest(
    [Range(1, Limites.QuantidadeMaxima, ErrorMessage = Limites.MensagemQuantidade)]
    int Quantidade,
    [Range(typeof(decimal), Limites.PrecoMinimo, Limites.PrecoMaximo, ParseLimitsInInvariantCulture = true, ErrorMessage = Limites.MensagemPreco)]
    decimal PrecoUnitario);
