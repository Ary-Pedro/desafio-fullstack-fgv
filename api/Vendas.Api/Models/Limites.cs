namespace Vendas.Api.Models;

// Limites de entrada da API: cada valor fica junto da mensagem que o cita.
// Os tamanhos de texto acompanham as colunas de db/schema.sql.
public static class Limites
{
    public const int CnpjTamanho = 18; // com a máscara; a coluna guarda os 14 caracteres
    public const string MensagemCnpjTamanho = "CNPJ deve ter até 18 caracteres.";

    public const int NomeTamanho = 150;
    public const string MensagemNomeTamanho = "Nome deve ter até 150 caracteres.";

    public const int EmailTamanho = 254;
    public const string MensagemEmailTamanho = "E-mail deve ter até 254 caracteres.";

    // Texto porque atributos não aceitam decimal.
    public const string PrecoMinimo = "0.01";
    public const string PrecoMaximo = "9999999.99";
    public const string MensagemPreco = "Preço deve estar entre 0,01 e 9.999.999,99.";

    public const int QuantidadeMaxima = 100_000;
    public const string MensagemQuantidade = "Quantidade deve estar entre 1 e 100.000.";

    public const int EstoqueMaximo = 1_000_000;
    public const string MensagemEstoque = "Estoque deve estar entre 0 e 1.000.000.";
    public const string MensagemEstoqueMaximo = "O estoque passaria do máximo de 1.000.000 unidades.";

    public const int BuscaTamanho = 150;
    public const string MensagemBusca = "Busca deve ter até 150 caracteres.";

    public const int PaginaMaxima = 1_000_000;
    public const string MensagemPagina = "Página deve estar entre 1 e 1.000.000.";

    public const int TamanhoPaginaMaximo = 100;
    public const string MensagemTamanhoPagina = "Tamanho da página deve estar entre 1 e 100.";

    // Maior valor que cabe em DECIMAL(18,2), para subtotal e total do pedido.
    public const decimal ValorMaximo = 9999999999999999.99m;
}
