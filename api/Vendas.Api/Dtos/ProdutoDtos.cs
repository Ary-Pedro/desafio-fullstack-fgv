using System.ComponentModel.DataAnnotations;
using Vendas.Api.Models;

namespace Vendas.Api.Dtos;

public record CriarProdutoRequest(
    [Required(ErrorMessage = "Nome é obrigatório.")]
    [StringLength(Limites.NomeTamanho, ErrorMessage = Limites.MensagemNomeTamanho)]
    string Nome,
    [Range(typeof(decimal), Limites.PrecoMinimo, Limites.PrecoMaximo, ParseLimitsInInvariantCulture = true, ErrorMessage = Limites.MensagemPreco)]
    decimal Preco,
    [Required(ErrorMessage = "Estoque é obrigatório.")]
    [Range(0, Limites.EstoqueMaximo, ErrorMessage = Limites.MensagemEstoque)]
    int? Estoque);

public record EntradaEstoqueRequest(
    [Required(ErrorMessage = "Quantidade é obrigatória.")]
    [Range(1, Limites.QuantidadeMaxima, ErrorMessage = Limites.MensagemQuantidade)]
    int? Quantidade);

public record ProdutoResponse(int CodProduto, string Nome, decimal Preco, int Estoque);
