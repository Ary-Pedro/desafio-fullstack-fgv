using System.ComponentModel.DataAnnotations;

namespace Vendas.Api.Dtos;

public record CriarClienteRequest(
    [Required(ErrorMessage = "CNPJ é obrigatório.")]
    [StringLength(18, ErrorMessage = "CNPJ deve ter até 18 caracteres.")]
    string Cnpj,
    [Required(ErrorMessage = "Nome é obrigatório.")]
    [StringLength(150, ErrorMessage = "Nome deve ter até 150 caracteres.")]
    string Nome,
    [Required(ErrorMessage = "E-mail é obrigatório.")]
    [EmailAddress(ErrorMessage = "E-mail inválido.")]
    [StringLength(254, ErrorMessage = "E-mail deve ter até 254 caracteres.")]
    string Email);

public record ClienteResponse(int CodCliente, string Cnpj, string Nome, string Email, DateTimeOffset DataCadastro);
