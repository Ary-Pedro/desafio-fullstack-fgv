using Dapper;
using Vendas.Api.Data;
using Vendas.Api.Tests;
using Xunit;

namespace Vendas.Api.Tests.Integracao;

[Collection("Banco Repositorios")]
public class BancoIntegracaoTests(BancoRepositoriosFixture banco)
{
    [Fact]
    public async Task SchemaRodadoDuasVezes_NaoFalhaENaoPerdeDados()
    {
        var nome = "Preservado " + CnpjGerador.Proximo();
        await banco.ExecutarAsync("INSERT INTO Cliente (CNPJ, Nome, Email) VALUES (@Cnpj, @Nome, 'p@exemplo.com')",
            new { Cnpj = CnpjGerador.Proximo(), Nome = nome });
        var script = await File.ReadAllTextAsync(Path.Combine(AppContext.BaseDirectory, "db", "schema.sql"));

        await banco.ExecutarAsync(script);
        await BancoInicializador.GarantirAsync(banco.ConnectionString);

        var quantidade = await banco.ConsultarAsync<int>("SELECT COUNT(*) FROM Cliente WHERE Nome = @Nome", new { Nome = nome });
        Assert.Equal(1, quantidade);
        Assert.Equal(1, await banco.ConsultarAsync<int>("SELECT COUNT(*) FROM sys.tables WHERE name = 'RelVendaDiaria'"));
    }

    [Fact]
    public async Task BancoCriado_LigaLeituraComVersaoDeLinha()
    {
        var ligado = await banco.ConsultarAsync<bool>("SELECT is_read_committed_snapshot_on FROM sys.databases WHERE name = DB_NAME()");

        Assert.True(ligado);
    }
}
