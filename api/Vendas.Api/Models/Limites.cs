namespace Vendas.Api.Models;

// Limites aceitos pela API, cada um ao lado da sua mensagem de erro.
// Os tamanhos de texto são os mesmos das colunas em db/schema.sql.
public static class Limites
{
    public const int CnpjTamanho = 18; // com a máscara; a coluna guarda os 14 caracteres
    public const string MensagemCnpjTamanho = "CNPJ deve ter até 18 caracteres.";

    public const int NomeTamanho = 150;
    public const string MensagemNomeTamanho = "Nome deve ter até 150 caracteres.";

    public const int EmailTamanho = 254;
    public const string MensagemEmailTamanho = "E-mail deve ter até 254 caracteres.";

    // São textos porque os atributos do C# não aceitam decimal.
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

    // Até este limite, a conta de quantos registros pular (página x tamanho da página) cabe em um int.
    public const int PaginaMaxima = 1_000_000;
    public const string MensagemPagina = "Página deve estar entre 1 e 1.000.000.";

    public const int TamanhoPaginaMaximo = 100;
    public const string MensagemTamanhoPagina = "Tamanho da página deve estar entre 1 e 100.";

    // Maior valor que cabe na coluna DECIMAL(18,2). Vale para o subtotal e para o total do pedido.
    public const decimal ValorMaximo = 9999999999999999.99m;
}
