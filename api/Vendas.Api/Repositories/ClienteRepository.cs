using Dapper;
using Microsoft.Data.SqlClient;
using Vendas.Api.Data;
using Vendas.Api.Dtos;
using Vendas.Api.Errors;
using Vendas.Api.Models;

namespace Vendas.Api.Repositories;

public interface IClienteRepository
{
    Task<PaginaResponse<ClienteResponse>> ListarAsync(string? busca, int page, int pageSize, CancellationToken ct);
    Task<ClienteResponse?> ObterAsync(int codCliente, CancellationToken ct);
    Task<ClienteResponse> InserirAsync(Cliente cliente, CancellationToken ct);
}

public class ClienteRepository(IDbConnectionFactory fabrica) : IClienteRepository
{
    public async Task<PaginaResponse<ClienteResponse>> ListarAsync(string? busca, int page, int pageSize, CancellationToken ct)
    {
        var parametros = new DynamicParameters();
        var where = "";
        if (busca is not null)
        {
            // CI_AI faz a busca ignorar maiúsculas e acentos: "joao" encontra "João".
            // Se a busca só tem pontos, barra ou traço, não há o que procurar no CNPJ, e o filtro usa só o nome.
            var cnpj = Cnpj.Normalizar(busca);
            where = cnpj.Length == 0
                ? "WHERE Nome COLLATE Latin1_General_CI_AI LIKE @Padrao ESCAPE '\\'"
                : "WHERE Nome COLLATE Latin1_General_CI_AI LIKE @Padrao ESCAPE '\\' OR CNPJ LIKE @PadraoCnpj ESCAPE '\\'";
            parametros.Add("Padrao", Busca.Padrao(busca));
            parametros.Add("PadraoCnpj", Busca.Padrao(cnpj));
        }
        parametros.Add("Offset", (page - 1) * pageSize);
        parametros.Add("PageSize", pageSize);

        var sql = $"""
            SELECT COUNT(*) FROM Cliente {where};

            SELECT CodCliente, CNPJ AS Cnpj, Nome, Email, DataCadastro
            FROM Cliente
            {where}
            ORDER BY Nome, CodCliente
            OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY;
            """;

        await using var conexao = await fabrica.OpenAsync(ct);
        using var multi = await conexao.QueryMultipleAsync(new CommandDefinition(sql, parametros, cancellationToken: ct));

        var total = await multi.ReadSingleAsync<int>();
        var itens = (await multi.ReadAsync<ClienteResponse>()).ToList();
        return new PaginaResponse<ClienteResponse>(itens, total, page, pageSize);
    }

    public async Task<ClienteResponse?> ObterAsync(int codCliente, CancellationToken ct)
    {
        const string sql = """
            SELECT CodCliente, CNPJ AS Cnpj, Nome, Email, DataCadastro
            FROM Cliente
            WHERE CodCliente = @CodCliente;
            """;

        await using var conexao = await fabrica.OpenAsync(ct);
        return await conexao.QuerySingleOrDefaultAsync<ClienteResponse>(
            new CommandDefinition(sql, new { CodCliente = codCliente }, cancellationToken: ct));
    }

    public async Task<ClienteResponse> InserirAsync(Cliente cliente, CancellationToken ct)
    {
        const string sql = """
            INSERT INTO Cliente (CNPJ, Nome, Email)
            OUTPUT INSERTED.CodCliente, INSERTED.CNPJ, INSERTED.Nome, INSERTED.Email, INSERTED.DataCadastro
            VALUES (@Cnpj, @Nome, @Email);
            """;

        // Envia o CNPJ com o mesmo tipo da coluna, CHAR(14).
        var cnpj = new DbString { Value = cliente.Cnpj, IsAnsi = true, IsFixedLength = true, Length = 14 };

        await using var conexao = await fabrica.OpenAsync(ct);
        try
        {
            return await conexao.QuerySingleAsync<ClienteResponse>(
                new CommandDefinition(sql, new { Cnpj = cnpj, cliente.Nome, cliente.Email }, cancellationToken: ct));
        }
        catch (SqlException ex) when (ex.Number is 2601 or 2627)
        {
            // 2601 e 2627 são os erros de valor repetido em coluna única.
            // Quem barra é o banco porque, se a API só consultasse antes, dois cadastros ao mesmo tempo passariam.
            throw new DomainException(TipoErro.Conflito, "CNPJ já cadastrado.");
        }
    }
}
