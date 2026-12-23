using Dapper;
using Microsoft.Data.SqlClient;

namespace Vendas.Api.Data;

// Só com Banco:CriarAoIniciar=true (desenvolvimento). Cria o banco se faltar e aplica db/schema.sql se a tabela Cliente não existir.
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
                END
                """, new { Nome = nome }, cancellationToken: ct));
        }

        await using var banco = new SqlConnection(connectionString);
        await banco.OpenAsync(ct);

        var existe = await banco.QuerySingleAsync<int>(new CommandDefinition(
            "SELECT CASE WHEN OBJECT_ID(N'dbo.Cliente', N'U') IS NULL THEN 0 ELSE 1 END", cancellationToken: ct));
        if (existe == 1)
            return;

        var script = await File.ReadAllTextAsync(Path.Combine(AppContext.BaseDirectory, "db", "schema.sql"), ct);
        await banco.ExecuteAsync(new CommandDefinition(script, cancellationToken: ct));
    }
}
