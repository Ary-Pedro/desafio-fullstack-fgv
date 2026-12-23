using System.Data.Common;
using Microsoft.Data.SqlClient;

namespace Vendas.Api.Data;

public class SqlConnectionFactory(IConfiguration configuration) : IDbConnectionFactory
{
    private readonly string _connectionString = configuration.GetConnectionString("Vendas")
        ?? throw new InvalidOperationException("ConnectionStrings:Vendas não configurada.");

    public async Task<DbConnection> OpenAsync(CancellationToken ct)
    {
        var conexao = new SqlConnection(_connectionString);
        try
        {
            await conexao.OpenAsync(ct);
            return conexao;
        }
        catch
        {
            await conexao.DisposeAsync();
            throw;
        }
    }
}
