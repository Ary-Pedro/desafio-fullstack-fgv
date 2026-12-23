using Dapper;
using Microsoft.Data.SqlClient;

namespace Vendas.Api.Data;

// Só com Banco:CriarAoIniciar=true (desenvolvimento). Cria o banco se faltar e aplica db/schema.sql, que é idempotente.
public static class BancoInicializador
{
    public static async Task GarantirAsync(string connectionString, CancellationToken ct = default)
    {
        var nome = new SqlConnectionStringBuilder(connectionString).InitialCatalog;
        var masterCs = new SqlConnectionStringBuilder(connectionString) { InitialCatalog = "master" }.ConnectionString;

        await using (var master = new SqlConnection(masterCs))
        {
            await master.ExecuteAsync(new CommandDefinition("""
                IF DB_ID(@Nome) IS NULL
                BEGIN
                    DECLARE @sql NVARCHAR(400) = N'CREATE DATABASE ' + QUOTENAME(@Nome);
                    EXEC sp_executesql @sql;
                    SET @sql = N'ALTER DATABASE ' + QUOTENAME(@Nome) + N' SET AUTO_CLOSE OFF';
                    EXEC sp_executesql @sql;
                    -- Consultas leem a última versão commitada sem esperar as gravações; a baixa de estoque usa UPDLOCK e UPDATE, que continuam bloqueando.
                    SET @sql = N'ALTER DATABASE ' + QUOTENAME(@Nome) + N' SET READ_COMMITTED_SNAPSHOT ON';
                    EXEC sp_executesql @sql;
                END
                """, new { Nome = nome }, cancellationToken: ct));
        }

        await using var banco = new SqlConnection(connectionString);
        await banco.OpenAsync(ct);

        var script = await File.ReadAllTextAsync(Path.Combine(AppContext.BaseDirectory, "db", "schema.sql"), ct);
        await banco.ExecuteAsync(new CommandDefinition(script, cancellationToken: ct));
    }
}
