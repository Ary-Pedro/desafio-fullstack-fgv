using System.Data.Common;

namespace Vendas.Api.Data;

// Toda conexão com o banco é aberta por aqui.
// O resto do código não precisa conhecer a string de conexão, e os testes podem usar uma versão falsa.
public interface IDbConnectionFactory
{
    Task<DbConnection> OpenAsync(CancellationToken ct);
}
