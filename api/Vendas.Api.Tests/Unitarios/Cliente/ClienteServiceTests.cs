using Vendas.Api.Errors;
using Vendas.Api.Models;
using Vendas.Api.Services;

namespace Vendas.Api.Tests.Unitarios;

public class ClienteServiceTests
{
    [Fact]
    public async Task ObterClienteInexistente_RecusaComNaoEncontrado()
    {
        var servico = new ClienteService(new FakeClienteRepository(new FakeBanco()));

        var erro = await Assert.ThrowsAsync<DomainException>(() => servico.ObterAsync(999, default));

        Assert.Equal(TipoErro.NaoEncontrado, erro.Tipo);
        Assert.Equal("Cliente não encontrado.", erro.Message);
    }

    [Fact]
    public async Task PaginaAlemDoFim_DevolveItensVaziosComTotal()
    {
        var repo = new FakeClienteRepository(new FakeBanco());
        await repo.InserirAsync(Cliente.Criar("11222333000181", "Ana", "ana@exemplo.com"), default);
        var servico = new ClienteService(repo);

        var pagina = await servico.ListarAsync(null, 50, 20, default);

        Assert.Empty(pagina.Itens);
        Assert.Equal(1, pagina.Total);
    }
}
