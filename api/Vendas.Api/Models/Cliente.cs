using Vendas.Api.Errors;

namespace Vendas.Api.Models;

public record Cliente(int CodCliente, string Cnpj, string Nome, string Email)
{
    public static DomainException NaoEncontrado() => new(TipoErro.NaoEncontrado, "Cliente não encontrado.");

    // Usa o nome completo da classe Cnpj porque, dentro deste record, "Cnpj" é a propriedade.
    public static Cliente Criar(string cnpj, string nome, string email)
    {
        return new Cliente(0, Vendas.Api.Models.Cnpj.NormalizarOuErro(cnpj), nome.Trim(), email.Trim());
    }
}
