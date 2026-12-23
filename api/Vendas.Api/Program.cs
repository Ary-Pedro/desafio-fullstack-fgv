using Microsoft.AspNetCore.HttpLogging;
using Swashbuckle.AspNetCore.SwaggerUI;
using Vendas.Api.Data;
using Vendas.Api.Errors;
using Vendas.Api.Repositories;
using Vendas.Api.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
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
