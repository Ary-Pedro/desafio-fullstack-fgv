using Vendas.Api.Errors;

namespace Vendas.Api.Models;

public record Produto(int CodProduto, string Nome, decimal Preco, int Estoque)
{
    public static Produto Criar(string nome, decimal preco, int estoque)
    {
        if (preco != decimal.Round(preco, 2))
            throw new DomainException(TipoErro.Validacao, "Preço deve ter no máximo 2 casas decimais.");

        return new Produto(0, nome.Trim(), preco, estoque);
    }
}
