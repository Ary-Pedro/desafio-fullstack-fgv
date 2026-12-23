using System.Text.Json.Nodes;
using System.Text.Json.Serialization;
using Microsoft.OpenApi;
using Vendas.Api.Dtos;

namespace Vendas.Api.Documentacao;

// Tudo o que aparece no Swagger além das rotas: roteiro de teste, ordem das seções e exemplos preenchidos.
public static class DocumentacaoApi
{
    private const string Titulo = "Sistema de Vendas · API";

    private const string Roteiro = """
        Para testar uma venda do começo ao fim, siga esta ordem. Os exemplos já vêm preenchidos: basta clicar em **Execute**.

        1. **Clientes** → cadastrar um cliente.
        2. **Produtos** → cadastrar um produto com estoque.
        3. **Pedidos** → abrir um pedido com o CNPJ do cliente. Anote o `codPedido` da resposta.
        4. **Itens do pedido** → incluir o produto (use o `codPedido` em `id`), alterar e remover.
        5. **Pedidos** → consultar o pedido e conferir o total.

        Erros voltam com o motivo no campo `detail`; os de preenchimento, em `errors`, um por campo. Repetir um CNPJ ou pedir mais que o estoque são bons testes de recusa.
        """;

    // Ordem em que as seções aparecem: a mesma do roteiro.
    private static readonly (string Nome, string Descricao)[] Secoes =
    [
        ("Clientes", "Quem compra. O CNPJ não se repete."),
        ("Produtos", "O que se vende, com preço e estoque."),
        ("Pedidos", "Abertura e consulta de pedidos."),
        ("Itens do pedido", "Cada mudança atualiza o estoque e o valor total."),
        ("Resumo de vendas", "Vendas por dia e produto, geradas a partir dos pedidos."),
        ("Saúde", "Confere se a API está no ar."),
    ];

    private static readonly Dictionary<Type, JsonObject> Exemplos = new()
    {
        [typeof(CriarClienteRequest)] = new() { ["cnpj"] = "11.222.333/0001-81", ["nome"] = "Loja do João", ["email"] = "compras@loja-joao.com.br" },
        [typeof(CriarProdutoRequest)] = new() { ["nome"] = "Monitor 24 polegadas", ["preco"] = 899.90, ["estoque"] = 5 },
        [typeof(CriarPedidoRequest)] = new() { ["cnpj"] = "11.222.333/0001-81" },
        [typeof(AdicionarItemRequest)] = new() { ["codProduto"] = 1, ["quantidade"] = 2 },
        [typeof(AlterarItemRequest)] = new() { ["quantidade"] = 3, ["precoUnitario"] = 849.90 },
        [typeof(EntradaEstoqueRequest)] = new() { ["quantidade"] = 10 },
    };

    public static IServiceCollection AddDocumentacaoApi(this IServiceCollection servicos)
    {
        // Sem isto, a documentação descreve os números como "inteiro ou texto", e o Swagger não aceita o código digitado na rota.
        servicos.ConfigureHttpJsonOptions(o => o.SerializerOptions.NumberHandling = JsonNumberHandling.Strict);

        return servicos.AddOpenApi(o =>
        {
            o.AddDocumentTransformer((documento, _, _) =>
            {
                documento.Info.Title = Titulo;
                documento.Info.Description = Roteiro;
                documento.Tags = new HashSet<OpenApiTag>(Secoes.Select(s => new OpenApiTag { Name = s.Nome, Description = s.Descricao }));
                return Task.CompletedTask;
            });
            o.AddSchemaTransformer((esquema, contexto, _) =>
            {
                if (Exemplos.TryGetValue(contexto.JsonTypeInfo.Type, out var exemplo))
                    esquema.Examples = [exemplo.DeepClone()];
                // O resumo de vendas devolve a data como dd/mm/aaaa, e não no formato padrão do OpenAPI (aaaa-mm-dd).
                if (contexto.JsonTypeInfo.Type == typeof(VendaDiariaResponse) && esquema.Properties?["data"] is OpenApiSchema data)
                {
                    data.Format = null;
                    data.Examples = ["23/12/2026"];
                }
                return Task.CompletedTask;
            });
        });
    }

    public static void UsarSwagger(this WebApplication app)
    {
        app.MapOpenApi();
        // A pasta wwwroot só tem o visual do Swagger, então só é publicada quando ele está ligado.
        app.UseStaticFiles();
        app.UseSwaggerUI(o =>
        {
            o.SwaggerEndpoint("/openapi/v1.json", "v1");
            o.DocumentTitle = Titulo;
            o.InjectStylesheet("/swagger-ui/tema.css");
            o.InjectJavascript("/swagger-ui/rotulos.js");
            o.EnableTryItOutByDefault();
            o.DefaultModelsExpandDepth(-1);
            o.DisplayRequestDuration();
        });
    }
}
