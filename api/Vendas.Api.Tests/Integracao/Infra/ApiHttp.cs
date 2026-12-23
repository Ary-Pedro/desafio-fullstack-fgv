using System.Net.Http.Json;
using System.Text.Json;
using Vendas.Api.Dtos;

namespace Vendas.Api.Tests.Integracao;

public static class ApiHttp
{
    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    public static async Task<T> LerAsync<T>(this HttpResponseMessage resposta) =>
        (await resposta.Content.ReadFromJsonAsync<T>(Json))!;

    // Junta todos os textos da resposta (detail, title e mensagens de "errors"), para o teste procurar neles.
    public static async Task<List<string>> TextosAsync(this HttpResponseMessage resposta)
    {
        using var doc = JsonDocument.Parse(await resposta.Content.ReadAsStringAsync());
        var textos = new List<string>();
        void Coletar(JsonElement e)
        {
            switch (e.ValueKind)
            {
                case JsonValueKind.String: textos.Add(e.GetString()!); break;
                case JsonValueKind.Array: foreach (var i in e.EnumerateArray()) Coletar(i); break;
                case JsonValueKind.Object: foreach (var p in e.EnumerateObject()) Coletar(p.Value); break;
            }
        }
        Coletar(doc.RootElement);
        return textos;
    }

    // Primeira mensagem de "errors", a que o front mostra.
    public static async Task<string> PrimeiraMensagemDeErroAsync(this HttpResponseMessage resposta)
    {
        using var doc = JsonDocument.Parse(await resposta.Content.ReadAsStringAsync());
        return doc.RootElement.GetProperty("errors").EnumerateObject().First().Value[0].GetString()!;
    }

    public static async Task<ClienteResponse> CriarClienteAsync(HttpClient http, string cnpj,
        string nome = "Cliente Teste", string email = "cliente@exemplo.com")
    {
        var r = await http.PostAsJsonAsync("/api/clientes", new CriarClienteRequest(cnpj, nome, email), Json);
        r.EnsureSuccessStatusCode();
        return await r.LerAsync<ClienteResponse>();
    }

    public static async Task<ProdutoResponse> CriarProdutoAsync(HttpClient http, decimal preco, int estoque,
        string nome = "Produto Teste")
    {
        var r = await http.PostAsJsonAsync("/api/produtos", new CriarProdutoRequest(nome, preco, estoque), Json);
        r.EnsureSuccessStatusCode();
        return await r.LerAsync<ProdutoResponse>();
    }

    public static async Task<PedidoResponse> CriarPedidoAsync(HttpClient http, string cnpj)
    {
        var r = await http.PostAsJsonAsync("/api/pedidos", new CriarPedidoRequest(cnpj), Json);
        r.EnsureSuccessStatusCode();
        return await r.LerAsync<PedidoResponse>();
    }

    public static Task<HttpResponseMessage> AdicionarItemAsync(HttpClient http, int codPedido, int codProduto, int quantidade) =>
        http.PostAsJsonAsync($"/api/pedidos/{codPedido}/itens", new AdicionarItemRequest(codProduto, quantidade), Json);

    public static Task<HttpResponseMessage> AlterarItemAsync(HttpClient http, int codPedido, int codProduto, int quantidade, decimal preco) =>
        http.PutAsJsonAsync($"/api/pedidos/{codPedido}/itens/{codProduto}", new AlterarItemRequest(quantidade, preco), Json);

    // Percorre as páginas até achar o produto, porque a listagem é paginada.
    public static async Task<ProdutoResponse> ProdutoAsync(HttpClient http, int codProduto)
    {
        for (var pagina = 1; ; pagina++)
        {
            var lista = await (await http.GetAsync($"/api/produtos?page={pagina}&pageSize=100")).LerAsync<PaginaResponse<ProdutoResponse>>();
            var achado = lista.Itens.FirstOrDefault(p => p.CodProduto == codProduto);
            if (achado is not null)
                return achado;
            if (pagina * lista.PageSize >= lista.Total)
                throw new InvalidOperationException($"Produto {codProduto} não encontrado na listagem.");
        }
    }
}
