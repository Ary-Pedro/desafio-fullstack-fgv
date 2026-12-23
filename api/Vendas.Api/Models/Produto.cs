using Vendas.Api.Errors;

namespace Vendas.Api.Models;

public record Produto(int CodProduto, string Nome, decimal Preco, int Estoque)
{
    public static Produto Criar(string nome, decimal preco, int estoque)
    {
        ValidarCasasDecimais(preco);

        return new Produto(0, nome.Trim(), preco, estoque);
    }

    // Recusa o preço com mais de 2 casas decimais, porque o banco arredondaria sem avisar.
    public static void ValidarCasasDecimais(decimal preco)
    {
        if (preco != decimal.Round(preco, 2))
            throw new DomainException(TipoErro.Validacao, "Preço deve ter no máximo 2 casas decimais.");
    }

    public static DomainException NaoEncontrado() => new(TipoErro.NaoEncontrado, "Produto não encontrado.");

    public DomainException EstoqueInsuficiente() =>
        new(TipoErro.Conflito, $"Estoque insuficiente para {Nome}: disponível {Estoque}.", "Estoque", Estoque.ToString());
}
