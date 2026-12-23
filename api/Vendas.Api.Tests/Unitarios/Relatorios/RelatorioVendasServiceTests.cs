using System.Data.Common;
using Vendas.Api.Dtos;
using Vendas.Api.Errors;
using Vendas.Api.Repositories;
using Vendas.Api.Services;

namespace Vendas.Api.Tests.Unitarios;

public class RelatorioVendasServiceTests
{
    private static readonly DateOnly Dia = new(2030, 6, 1);

    [Fact]
    public async Task ListarComInicioDepoisDoFim_RecusaComValidacao()
    {
        var servico = new RelatorioVendasService(new FakeConexaoFabrica(new FakeBanco()), new RepositorioVazio());

        var erro = await Assert.ThrowsAsync<DomainException>(() => servico.ListarAsync(Dia.AddDays(1), Dia, default));

        Assert.Equal(TipoErro.Validacao, erro.Tipo);
        Assert.Equal("Data inicial maior que a data final.", erro.Message);
    }

    [Fact]
    public async Task ListarPeriodoSemVendas_DevolveListaVazia()
    {
        var servico = new RelatorioVendasService(new FakeConexaoFabrica(new FakeBanco()), new RepositorioVazio());

        var linhas = await servico.ListarAsync(Dia, Dia, default);

        Assert.Empty(linhas);
    }

    // Só a leitura é usada nestes testes; o restante do repositório não deve ser chamado.
    private sealed class RepositorioVazio : IRelatorioVendasRepository
    {
        public Task<IReadOnlyList<Vendas.Api.Models.ItemVenda>> ExtrairItensAsync(DbTransaction tx, DateTimeOffset? inicio, DateTimeOffset? fimExclusivo, CancellationToken ct) =>
            throw new NotSupportedException();
        public Task ApagarPeriodoAsync(DbTransaction tx, DateOnly inicio, DateOnly fim, CancellationToken ct) =>
            throw new NotSupportedException();
        public Task InserirAsync(DbTransaction tx, IReadOnlyList<Vendas.Api.Models.VendaDiaria> linhas, CancellationToken ct) =>
            throw new NotSupportedException();
        public Task<IReadOnlyList<VendaDiariaResponse>> ListarAsync(DateOnly inicio, DateOnly fim, CancellationToken ct) =>
            Task.FromResult<IReadOnlyList<VendaDiariaResponse>>([]);
    }
}
