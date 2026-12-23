using System.Text.Json;
using Dapper;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Vendas.Api.Data;
using Xunit;

namespace Vendas.Api.Tests.Integracao;

// Sobe a API em memória apontando só para o banco de teste informado.
public sealed class VendasFactory(string connectionString) : WebApplicationFactory<Program>
{
    protected override void ConfigureWebHost(IWebHostBuilder builder) =>
        builder.ConfigureAppConfiguration(cfg => cfg.AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["ConnectionStrings:Vendas"] = connectionString,
            ["Banco:CriarAoIniciar"] = "false",
            ["Cors:Origem"] = "http://localhost:3000",
        }));
}

// Cada coleção cria VendasTeste_<marca>_<guid> e o apaga no fim. Nunca usa outro nome.
public abstract class BancoFixture(string marca) : IAsyncLifetime
{
    private const string Prefixo = "VendasTeste_";
    private readonly string _nome = Prefixo + marca + "_" + Guid.NewGuid().ToString("N")[..8];
    private string _masterCs = "";

    public string ConnectionString { get; private set; } = "";
    public VendasFactory Factory { get; private set; } = null!;
    public HttpClient Http { get; private set; } = null!;

    public async Task InitializeAsync()
    {
        ConnectionString = new SqlConnectionStringBuilder
        {
            DataSource = @"(localdb)\MSSQLLocalDB",
            InitialCatalog = _nome,
            IntegratedSecurity = true,
            TrustServerCertificate = true,
            ConnectTimeout = 60,
        }.ConnectionString;
        _masterCs = new SqlConnectionStringBuilder(ConnectionString) { InitialCatalog = "master" }.ConnectionString;

        await BancoInicializador.GarantirAsync(ConnectionString);

        Factory = new VendasFactory(ConnectionString);
        var configurada = Factory.Services.GetRequiredService<Microsoft.Extensions.Configuration.IConfiguration>()
            .GetConnectionString("Vendas");
        if (configurada != ConnectionString)
            throw new InvalidOperationException("A API não está apontando para o banco de teste. Abortando.");
        Http = Factory.CreateClient();
    }

    public async Task DisposeAsync()
    {
        Http?.Dispose();
        Factory?.Dispose();

        if (!_nome.StartsWith(Prefixo, StringComparison.Ordinal))
            throw new InvalidOperationException("Recusa apagar banco fora do prefixo de teste.");
        // SINGLE_USER encerra só as conexões deste banco.
        // Encerrar todas (ClearAllPools) atrapalharia os testes que ainda estão rodando.
        await using var master = new SqlConnection(_masterCs);
        await master.ExecuteAsync("""
            IF DB_ID(@Nome) IS NOT NULL
            BEGIN
                DECLARE @sql NVARCHAR(400) = N'ALTER DATABASE ' + QUOTENAME(@Nome) + N' SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE ' + QUOTENAME(@Nome) + N';';
                EXEC sp_executesql @sql;
            END
            """, new { Nome = _nome });
    }

    // Acesso direto ao banco de teste, para preparar datas e conferir o que foi gravado.
    public async Task<T> ConsultarAsync<T>(string sql, object? parametros = null)
    {
        await using var conexao = new SqlConnection(ConnectionString);
        return await conexao.QuerySingleAsync<T>(sql, parametros);
    }

    public async Task ExecutarAsync(string sql, object? parametros = null)
    {
        await using var conexao = new SqlConnection(ConnectionString);
        await conexao.ExecuteAsync(sql, parametros);
    }
}

public sealed class BancoClientesFixture() : BancoFixture("Clientes");
public sealed class BancoProdutosFixture() : BancoFixture("Produtos");
public sealed class BancoPedidosFixture() : BancoFixture("Pedidos");
public sealed class BancoItensFixture() : BancoFixture("Itens");
public sealed class BancoRepositoriosFixture() : BancoFixture("Repositorios");
public sealed class BancoRelatoriosFixture() : BancoFixture("Relatorios");
public sealed class BancoConcorrenciaFixture() : BancoFixture("Concorrencia");

[CollectionDefinition("Banco Clientes")]
public sealed class ColecaoClientes : ICollectionFixture<BancoClientesFixture>;

[CollectionDefinition("Banco Produtos")]
public sealed class ColecaoProdutos : ICollectionFixture<BancoProdutosFixture>;

[CollectionDefinition("Banco Pedidos")]
public sealed class ColecaoPedidos : ICollectionFixture<BancoPedidosFixture>;

[CollectionDefinition("Banco Itens")]
public sealed class ColecaoItens : ICollectionFixture<BancoItensFixture>;

[CollectionDefinition("Banco Repositorios")]
public sealed class ColecaoRepositorios : ICollectionFixture<BancoRepositoriosFixture>;

[CollectionDefinition("Banco Relatorios")]
public sealed class ColecaoRelatorios : ICollectionFixture<BancoRelatoriosFixture>;

[CollectionDefinition("Banco Concorrencia")]
public sealed class ColecaoConcorrencia : ICollectionFixture<BancoConcorrenciaFixture>;
