using Microsoft.AspNetCore.HttpLogging;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Infrastructure;
using Swashbuckle.AspNetCore.SwaggerUI;
using Vendas.Api.Data;
using Vendas.Api.Errors;
using Vendas.Api.Repositories;
using Vendas.Api.Services;

var builder = WebApplication.CreateBuilder(args);
var camposNumericos = new HashSet<string> { "Preco", "PrecoUnitario", "Quantidade", "Estoque" };

builder.Services.AddControllers().ConfigureApiBehaviorOptions(o => o.InvalidModelStateResponseFactory = contexto =>
{
    var logger = contexto.HttpContext.RequestServices.GetRequiredService<ILogger<Program>>();
    foreach (var (campo, erro) in contexto.ModelState
        .Where(e => camposNumericos.Contains(e.Key))
        .SelectMany(e => e.Value!.Errors.Select(er => (e.Key, er.ErrorMessage))))
        logger.LogWarning("Valor recusado. Rota {Rota}, campo {Campo}: {Motivo}.",
            contexto.HttpContext.Request.Path, campo, erro);

    var problema = contexto.HttpContext.RequestServices.GetRequiredService<ProblemDetailsFactory>()
        .CreateValidationProblemDetails(contexto.HttpContext, contexto.ModelState);
    return new BadRequestObjectResult(problema);
});
builder.Services.AddOpenApi();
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

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.UseSwaggerUI(o => o.SwaggerEndpoint("/openapi/v1.json", "v1"));
}

app.MapGet("/health", () => Results.Ok());
app.MapControllers();

app.Run();
