using Microsoft.AspNetCore.HttpLogging;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Infrastructure;
using System.Text.Json.Serialization;
using Vendas.Api.Documentacao;
using Vendas.Api.Data;
using Vendas.Api.Errors;
using Vendas.Api.Repositories;
using Vendas.Api.Services;

var builder = WebApplication.CreateBuilder(args);
var camposNumericos = new HashSet<string> { "preco", "precoUnitario", "quantidade", "estoque" };

// Número escrito como texto ("5") seria aceito em silêncio; Strict recusa.
builder.Services.AddControllers(o =>
    o.ModelBindingMessageProvider.SetMissingRequestBodyRequiredValueAccessor(() => ErrosDeEntrada.MensagemCorpoVazio))
    .AddJsonOptions(o => o.JsonSerializerOptions.NumberHandling = JsonNumberHandling.Strict)
    .ConfigureApiBehaviorOptions(o => o.InvalidModelStateResponseFactory = contexto =>
{
    var logger = contexto.HttpContext.RequestServices.GetRequiredService<ILogger<Program>>();
    foreach (var (chave, entrada) in contexto.ModelState
        .Where(e => camposNumericos.Contains(ErrosDeEntrada.NomeDoCampo(e.Key))))
        foreach (var erro in entrada!.Errors)
            logger.LogWarning("Valor recusado. Rota {Rota}, campo {Campo}: {Motivo}.",
                contexto.HttpContext.Request.Path, ErrosDeEntrada.NomeDoCampo(chave), ErrosDeEntrada.Mensagem(chave, erro));

    var problema = contexto.HttpContext.RequestServices.GetRequiredService<ProblemDetailsFactory>()
        .CreateValidationProblemDetails(contexto.HttpContext, ErrosDeEntrada.Traduzir(contexto.ModelState));
    return new BadRequestObjectResult(problema);
});
builder.Services.AddDocumentacaoApi();
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<ErrosHandler>();
builder.Services.AddHttpLogging(o => o.LoggingFields = HttpLoggingFields.RequestMethod
    | HttpLoggingFields.RequestPath | HttpLoggingFields.ResponseStatusCode | HttpLoggingFields.Duration);
builder.Services.AddCors(o => o.AddDefaultPolicy(p =>
    p.WithOrigins(builder.Configuration["Cors:Origem"]!).AllowAnyHeader().AllowAnyMethod()));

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

if (app.Configuration.GetValue<bool>("Banco:CriarAoIniciar"))
    await BancoInicializador.GarantirAsync(app.Configuration.GetConnectionString("Vendas")!);

app.UseExceptionHandler();
app.Use(async (contexto, proximo) =>
{
    contexto.Response.Headers["X-Content-Type-Options"] = "nosniff";
    contexto.Response.Headers["X-Frame-Options"] = "DENY";
    await proximo(contexto);
});
app.UseHttpLogging();
app.UseCors();

// Fora do desenvolvimento, o Swagger só aparece quando ligado de propósito.
if (app.Environment.IsDevelopment() || app.Configuration.GetValue<bool>("Swagger:Habilitado"))
    app.UsarSwagger();

app.MapGet("/health", () => Results.Ok(new { status = "ok" }))
    .WithTags("Saúde")
    .WithSummary("Conferir se a API está no ar");
app.MapControllers();

app.Run();

// Expõe o ponto de entrada para o WebApplicationFactory dos testes de integração.
public partial class Program { }
