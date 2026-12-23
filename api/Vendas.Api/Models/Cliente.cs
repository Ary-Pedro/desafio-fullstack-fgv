using Vendas.Api.Errors;

namespace Vendas.Api.Models;

public record Cliente(int CodCliente, string Cnpj, string Nome, string Email)
{
    public static DomainException NaoEncontrado() => new(TipoErro.NaoEncontrado, "Cliente não encontrado.");

    // Vendas.Api.Models.Cnpj é qualificado porque a propriedade Cnpj esconde o tipo dentro do record.
    public static Cliente Criar(string cnpj, string nome, string email)
    {
        return new Cliente(0, Vendas.Api.Models.Cnpj.NormalizarOuErro(cnpj), nome.Trim(), email.Trim());
    }
}
