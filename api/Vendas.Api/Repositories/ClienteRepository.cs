using Dapper;
using Microsoft.Data.SqlClient;
using Vendas.Api.Data;
using Vendas.Api.Dtos;
using Vendas.Api.Errors;
using Vendas.Api.Models;

namespace Vendas.Api.Repositories;

public interface IClienteRepository
{
    Task<IReadOnlyList<ClienteResponse>> ListarAsync(CancellationToken ct);
    Task<ClienteResponse> InserirAsync(Cliente cliente, CancellationToken ct);
}

public class ClienteRepository(IDbConnectionFactory fabrica) : IClienteRepository
{
    public async Task<IReadOnlyList<ClienteResponse>> ListarAsync(CancellationToken ct)
    {
        const string sql = """
            SELECT CodCliente, CNPJ AS Cnpj, Nome, Email, DataCadastro
            FROM Cliente
            ORDER BY Nome;
            """;

        await using var conexao = await fabrica.OpenAsync(ct);
        var clientes = await conexao.QueryAsync<ClienteResponse>(
            new CommandDefinition(sql, cancellationToken: ct));
        return clientes.ToList();
    }

    public async Task<ClienteResponse> InserirAsync(Cliente cliente, CancellationToken ct)
    {
        const string sql = """
            INSERT INTO Cliente (CNPJ, Nome, Email)
            OUTPUT INSERTED.CodCliente, INSERTED.CNPJ, INSERTED.Nome, INSERTED.Email, INSERTED.DataCadastro
            VALUES (@Cnpj, @Nome, @Email);
            """;

        // CNPJ é CHAR(14): tamanho fixo evita conversão implícita no índice único.
        var cnpj = new DbString { Value = cliente.Cnpj, IsAnsi = true, IsFixedLength = true, Length = 14 };

        await using var conexao = await fabrica.OpenAsync(ct);
        try
        {
            return await conexao.QuerySingleAsync<ClienteResponse>(
                new CommandDefinition(sql, new { Cnpj = cnpj, cliente.Nome, cliente.Email }, cancellationToken: ct));
        }
        catch (SqlException ex) when (ex.Number is 2601 or 2627)
        {
            throw new DomainException(TipoErro.Conflito, "CNPJ já cadastrado.");
        }
    }
}
