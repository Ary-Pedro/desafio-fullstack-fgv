using System.ComponentModel.DataAnnotations;

namespace Vendas.Api.Dtos;

public record CriarProdutoRequest(
    [Required(ErrorMessage = "Nome é obrigatório.")]
    [StringLength(150, ErrorMessage = "Nome deve ter até 150 caracteres.")]
    string Nome,
    [Range(typeof(decimal), "0.01", "9999999.99", ParseLimitsInInvariantCulture = true, ErrorMessage = "Preço deve estar entre 0,01 e 9.999.999,99.")]
    decimal Preco,
    [Range(0, 1000000, ErrorMessage = "Estoque deve estar entre 0 e 1.000.000.")]
    int Estoque);

public record ProdutoResponse(int CodProduto, string Nome, decimal Preco, int Estoque);
