using Vendas.Api.Errors;

namespace Vendas.Api.Models;

public record Cliente(int CodCliente, string Cnpj, string Nome, string Email)
{
    // Vendas.Api.Models.Cnpj é qualificado porque a propriedade Cnpj esconde o tipo dentro do record.
    public static Cliente Criar(string cnpj, string nome, string email)
    {
        if (!Vendas.Api.Models.Cnpj.Validar(cnpj))
            throw new DomainException(TipoErro.Validacao, "CNPJ inválido.");

        return new Cliente(0, Vendas.Api.Models.Cnpj.Normalizar(cnpj), nome.Trim(), email.Trim());
    }
}
