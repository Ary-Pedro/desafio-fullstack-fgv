using Dapper;
using Microsoft.Data.SqlClient;

namespace Vendas.Api.Data;

// Cria o banco, se ele ainda não existir, e aplica db/schema.sql.
// A API só chama isto com Banco:CriarAoIniciar=true, usado em desenvolvimento.
public static class BancoInicializador
{
    // Em disco lento, criar o banco passa dos 30 segundos que cada comando tem por padrão, e a API não subiria.
    private const int LimiteSegundos = 300;

    public static async Task GarantirAsync(string connectionString, CancellationToken ct = default)
    {
        var nome = new SqlConnectionStringBuilder(connectionString).InitialCatalog;
        // Conecta no master porque o banco do projeto pode ainda não existir.
        var masterCs = new SqlConnectionStringBuilder(connectionString) { InitialCatalog = "master" }.ConnectionString;

        await using (var master = new SqlConnection(masterCs))
        {
            await master.ExecuteAsync(new CommandDefinition("""
                IF DB_ID(@Nome) IS NULL
                BEGIN
                    -- CREATE DATABASE não aceita parâmetro, então o nome entra no texto do comando.
                    -- QUOTENAME protege esse nome contra injeção de SQL.
                    DECLARE @sql NVARCHAR(400) = N'CREATE DATABASE ' + QUOTENAME(@Nome);
                    EXEC sp_executesql @sql;
                    -- Sem isto, o banco é fechado quando ninguém está usando, e a consulta seguinte demora mais.
                    SET @sql = N'ALTER DATABASE ' + QUOTENAME(@Nome) + N' SET AUTO_CLOSE OFF';
                    EXEC sp_executesql @sql;
                    -- Quem consulta não espera quem está gravando: lê a última versão confirmada dos dados.
                    SET @sql = N'ALTER DATABASE ' + QUOTENAME(@Nome) + N' SET READ_COMMITTED_SNAPSHOT ON';
                    EXEC sp_executesql @sql;
                END
                """, new { Nome = nome }, commandTimeout: LimiteSegundos, cancellationToken: ct));
        }

        await using var banco = new SqlConnection(connectionString);
        await banco.OpenAsync(ct);

        var script = await File.ReadAllTextAsync(Path.Combine(AppContext.BaseDirectory, "db", "schema.sql"), ct);
        await banco.ExecuteAsync(new CommandDefinition(script, commandTimeout: LimiteSegundos, cancellationToken: ct));
    }
}
