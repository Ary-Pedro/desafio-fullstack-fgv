using System.ComponentModel.DataAnnotations;
using Vendas.Api.Models;

namespace Vendas.Api.Dtos;

public record CriarClienteRequest(
    [Required(ErrorMessage = "CNPJ é obrigatório.")]
    [StringLength(Limites.CnpjTamanho, ErrorMessage = Limites.MensagemCnpjTamanho)]
    string Cnpj,
    [Required(ErrorMessage = "Nome é obrigatório.")]
    [StringLength(Limites.NomeTamanho, ErrorMessage = Limites.MensagemNomeTamanho)]
    string Nome,
    [Required(ErrorMessage = "E-mail é obrigatório.")]
    [EmailAddress(ErrorMessage = "E-mail inválido.")]
    [StringLength(Limites.EmailTamanho, ErrorMessage = Limites.MensagemEmailTamanho)]
    string Email);

public record ClienteResponse(int CodCliente, string Cnpj, string Nome, string Email, DateTimeOffset DataCadastro);
