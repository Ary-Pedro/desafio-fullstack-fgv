using System.Text.Json.Serialization;
using Microsoft.AspNetCore.HttpLogging;
using Vendas.Api.Data;
using Vendas.Api.Documentacao;
using Vendas.Api.Errors;
using Vendas.Api.Repositories;
using Vendas.Api.Services;

var builder = WebApplication.CreateBuilder(args);

// Recusa número enviado como texto ("5"), que o ASP.NET aceitaria por padrão.
builder.Services.AddControllers()
    .AddJsonOptions(o => o.JsonSerializerOptions.NumberHandling = JsonNumberHandling.Strict);
builder.Services.AddDocumentacaoApi();
builder.Services.AddTratamentoDeErros();
// Registra só método, caminho, status e duração. O corpo e os filtros ficam fora do log porque podem ter CNPJ e e-mail.
builder.Services.AddHttpLogging(o => o.LoggingFields = HttpLoggingFields.RequestMethod
    | HttpLoggingFields.RequestPath | HttpLoggingFields.ResponseStatusCode | HttpLoggingFields.Duration);
// No navegador, só o endereço do front pode chamar a API. Em produção, ele tem de ser informado, ou a API não sobe.
builder.Services.AddCors(o => o.AddDefaultPolicy(p =>
    p.WithOrigins(builder.Configuration["Cors:Origem"]
        ?? throw new InvalidOperationException("Cors:Origem não configurada.")).AllowAnyHeader().AllowAnyMethod()));

// A fábrica só guarda a string de conexão, então uma serve para toda a API.
// Services e Repositories são criados a cada requisição.
builder.Services.AddSingleton<IDbConnectionFactory, SqlConnectionFactory>();
builder.Services.AddScoped<IClienteService, ClienteService>();
builder.Services.AddScoped<IClienteRepository, ClienteRepository>();
builder.Services.AddScoped<IProdutoService, ProdutoService>();
builder.Services.AddScoped<IProdutoRepository, ProdutoRepository>();
builder.Services.AddScoped<IPedidoService, PedidoService>();
builder.Services.AddScoped<IPedidoRepository, PedidoRepository>();
builder.Services.AddScoped<IItemPedidoService, ItemPedidoService>();
builder.Services.AddScoped<IItemPedidoRepository, ItemPedidoRepository>();
builder.Services.AddScoped<IRelatorioVendasService, RelatorioVendasService>();
builder.Services.AddScoped<IRelatorioVendasRepository, RelatorioVendasRepository>();

var app = builder.Build();

// Cria a fábrica já na subida. Sem a conexão com o banco configurada, a API não sobe, em vez de falhar na primeira consulta.
app.Services.GetRequiredService<IDbConnectionFactory>();

// Só em desenvolvimento. Em produção, o banco é criado antes, com db/schema.sql.
if (app.Configuration.GetValue<bool>("Banco:CriarAoIniciar"))
    await BancoInicializador.GarantirAsync(app.Configuration.GetConnectionString("Vendas")!);

// Vem antes do tratamento de erros para registrar o status final da resposta.
app.UseHttpLogging();
// Cabeçalhos de segurança: o navegador não tenta adivinhar o tipo do conteúdo nem abre a resposta dentro de outro site.
app.Use(async (contexto, proximo) =>
{
    // São incluídos só na hora de enviar, porque o tratamento de erros apaga os cabeçalhos definidos antes.
    contexto.Response.OnStarting(() =>
    {
        contexto.Response.Headers["X-Content-Type-Options"] = "nosniff";
        contexto.Response.Headers["X-Frame-Options"] = "DENY";
        return Task.CompletedTask;
    });
    await proximo(contexto);
});
app.UseExceptionHandler();
// Rota ou método que não existe também responde no formato de erro da API, em vez de voltar sem corpo.
app.UseStatusCodePages();
app.UseCors();

// Ligado em todos os ambientes, para qualquer pessoa testar as rotas pelo navegador.
app.UseDocumentacaoApi();

// Informa só se a API está no ar, sem consultar o banco. Os testes E2E esperam esta resposta para começar.
app.MapGet("/health", () => Results.Ok(new { status = "ok" }))
    .WithTags("Saúde")
    .WithSummary("Conferir se a API está no ar");
app.MapControllers();

app.Run();

// Deixa a classe Program visível para os testes de integração, que sobem a API em memória.
public partial class Program { }
