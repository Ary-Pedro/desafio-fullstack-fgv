using System.ComponentModel.DataAnnotations;
using Vendas.Api.Models;

namespace Vendas.Api.Dtos;

// Os atributos conferem se o campo veio, o tamanho e o formato, antes de a requisição chegar ao Service.
// Os dígitos do CNPJ são conferidos em Models/Cnpj.cs.
public record CriarClienteRequest(
    [Required(ErrorMessage = "CNPJ é obrigatório.")]
    [StringLength(Limites.CnpjTamanho, ErrorMessage = Limites.MensagemCnpjTamanho)]
    string Cnpj,
    [Required(ErrorMessage = "Nome é obrigatório.")]
    [StringLength(Limites.NomeTamanho, ErrorMessage = Limites.MensagemNomeTamanho)]
    string Nome,
    [Required(ErrorMessage = "E-mail é obrigatório.")]
    // O atributo [EmailAddress] aceitaria "a@b". Esta expressão exige um ponto depois do @.
    // Espaços nas pontas são aceitos aqui e removidos antes de gravar.
    [RegularExpression(@"^\s*[^@\s]+@[^@\s.]+(\.[^@\s.]+)+\s*$", ErrorMessage = "E-mail inválido.")]
    [StringLength(Limites.EmailTamanho, ErrorMessage = Limites.MensagemEmailTamanho)]
    string Email);

public record ClienteResponse(int CodCliente, string Cnpj, string Nome, string Email, DateTimeOffset DataCadastro);
