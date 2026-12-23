using System.Data.Common;
using Microsoft.Data.SqlClient;

namespace Vendas.Api.Data;

public class SqlConnectionFactory(IConfiguration configuration) : IDbConnectionFactory
{
    // Por padrão, depois de uma falha, o SqlClient repete o mesmo erro por alguns segundos sem tentar conectar.
    // NeverBlock desliga isso, para que cada nova tentativa conecte de verdade.
    private readonly string _connectionString = new SqlConnectionStringBuilder(configuration.GetConnectionString("Vendas")
        ?? throw new InvalidOperationException("ConnectionStrings:Vendas não configurada."))
    { PoolBlockingPeriod = PoolBlockingPeriod.NeverBlock }.ConnectionString;

    // 109 e 233 são os erros que aparecem quando o LocalDB ainda está subindo. Nesses casos, tenta conectar até 3 vezes.
    // Só a abertura da conexão é repetida, nunca um comando. Assim, nada é gravado duas vezes.
    private static readonly SqlRetryLogicBaseProvider Repeticao = SqlConfigurableRetryFactory.CreateFixedRetryProvider(new SqlRetryLogicOption
    {
        NumberOfTries = 3,
        DeltaTime = TimeSpan.FromSeconds(1),
        TransientErrors = [109, 233],
    });

    public async Task<DbConnection> OpenAsync(CancellationToken ct)
    {
        var conexao = new SqlConnection(_connectionString) { RetryLogicProvider = Repeticao };
        try
        {
            await conexao.OpenAsync(ct);
            return conexao;
        }
        catch
        {
            // Se a abertura falhar, libera a conexão aqui, porque quem chamou não chega a recebê-la.
            await conexao.DisposeAsync();
            throw;
        }
    }
}
