using Vendas.Api.Dtos;
using Vendas.Api.Errors;
using Vendas.Api.Models;
using Vendas.Api.Services;
using Vendas.Api.Tests.Unitarios;

namespace Vendas.Api.Tests.Unitarios;

public class PedidoServiceTests
{
    private static readonly DateOnly Dia = new(2030, 6, 1);

    private static (FakeBanco banco, FakePedidoRepository repo, PedidoService servico) Montar(params string[] cnpjsCadastrados)
    {
        var banco = new FakeBanco();
        var clientes = new FakeClienteRepository(banco);
        foreach (var cnpj in cnpjsCadastrados)
            clientes.InserirAsync(Cliente.Criar(cnpj, "Cliente", "c@exemplo.com"), default).Wait();
        var repo = new FakePedidoRepository(banco);
        return (banco, repo, new PedidoService(new FakeConexaoFabrica(banco), repo));
    }

    [Fact]
    public async Task CnpjCadastrado_AbrePedidoComClienteERetornaVazio()
    {
        var (banco, _, servico) = Montar("11222333000181");

        var pedido = await servico.CriarAsync(new CriarPedidoRequest("11.222.333/0001-81"), default);

        Assert.True(pedido.CodPedido > 0);
        Assert.Equal("11222333000181", pedido.Cliente.Cnpj);
        Assert.Equal(0m, pedido.ValorTotal);
        Assert.Empty(pedido.Itens);
        Assert.Single(banco.Pedidos);
    }

    [Fact]
    public async Task CnpjAlfanumericoCadastrado_AbrePedidoComMascaraDiferente()
    {
        var (_, _, servico) = Montar("12ABC34501DE35");

        var pedido = await servico.CriarAsync(new CriarPedidoRequest("12abc.345/01de-35"), default);

        Assert.Equal("12ABC34501DE35", pedido.Cliente.Cnpj);
    }

    [Fact]
    public async Task CnpjNaoCadastrado_RecusaComNaoEncontrado()
    {
        var (banco, _, servico) = Montar("11222333000181");

        var erro = await Assert.ThrowsAsync<DomainException>(() =>
            servico.CriarAsync(new CriarPedidoRequest("12ABC34501DE35"), default));

        Assert.Equal(TipoErro.NaoEncontrado, erro.Tipo);
        Assert.Equal("Cliente não cadastrado para este CNPJ.", erro.Message);
        Assert.Empty(banco.Pedidos);
    }

    [Fact]
    public async Task CnpjInvalido_RecusaComValidacaoSemConsultarBanco()
    {
        var (_, repo, servico) = Montar("11222333000181");

        var erro = await Assert.ThrowsAsync<DomainException>(() =>
            servico.CriarAsync(new CriarPedidoRequest("11222333000180"), default));

        Assert.Equal(TipoErro.Validacao, erro.Tipo);
        Assert.Equal("CNPJ inválido.", erro.Message);
        Assert.Equal(0, repo.InseridosPorCnpj);
    }

    [Fact]
    public async Task FalhaAoLerOPedidoAberto_NaoGravaNada()
    {
        var (banco, _, _) = Montar("11222333000181");
        var repo = new FakePedidoRepository(banco) { FalhaAoLer = new InvalidOperationException("Conexão caiu.") };
        var servico = new PedidoService(new FakeConexaoFabrica(banco), repo);

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            servico.CriarAsync(new CriarPedidoRequest("11222333000181"), default));

        Assert.Equal(1, repo.InseridosPorCnpj);
        Assert.Empty(banco.Pedidos);
        Assert.Equal(0, banco.Commits);
    }

    [Fact]
    public async Task ObterPedidoInexistente_RecusaComNaoEncontrado()
    {
        var (_, _, servico) = Montar();

        var erro = await Assert.ThrowsAsync<DomainException>(() => servico.ObterAsync(999, default));

        Assert.Equal(TipoErro.NaoEncontrado, erro.Tipo);
        Assert.Equal("Pedido não encontrado.", erro.Message);
    }

    [Fact]
    public async Task DiaUnico_UsaMeiaNoiteDeBrasiliaComoInicioEFimExclusivo()
    {
        var (_, repo, servico) = Montar();

        await servico.ListarAsync(Dia, Dia, null, 1, 20, default);

        Assert.Equal(new DateTimeOffset(2030, 6, 1, 0, 0, 0, TimeSpan.FromHours(-3)), repo.UltimoInicio);
        Assert.Equal(new DateTimeOffset(2030, 6, 2, 0, 0, 0, TimeSpan.FromHours(-3)), repo.UltimoFimExclusivo);
    }

    [Fact]
    public async Task SemDatas_NaoImpoeLimiteDeData()
    {
        var (_, repo, servico) = Montar();

        await servico.ListarAsync(null, null, null, 1, 20, default);

        Assert.Null(repo.UltimoInicio);
        Assert.Null(repo.UltimoFimExclusivo);
    }

    [Fact]
    public async Task SoInicio_NaoImpoeFim()
    {
        var (_, repo, servico) = Montar();

        await servico.ListarAsync(Dia, null, null, 1, 20, default);

        Assert.Equal(new DateTimeOffset(2030, 6, 1, 0, 0, 0, TimeSpan.FromHours(-3)), repo.UltimoInicio);
        Assert.Null(repo.UltimoFimExclusivo);
    }

    [Fact]
    public async Task FimNoPenultimoDiaDoCalendario_NaoEstouraData()
    {
        var (_, repo, servico) = Montar();

        await servico.ListarAsync(null, DateOnly.MaxValue.AddDays(-1), null, 1, 20, default);

        Assert.Equal(new DateTimeOffset(9999, 12, 31, 0, 0, 0, TimeSpan.FromHours(-3)), repo.UltimoFimExclusivo);
    }

    [Fact]
    public async Task InicioNoPrimeiroDiaDoCalendario_NaoImpoeInicio()
    {
        var (_, repo, servico) = Montar();

        await servico.ListarAsync(DateOnly.MinValue, Dia, null, 1, 20, default);

        Assert.Null(repo.UltimoInicio);
        Assert.NotNull(repo.UltimoFimExclusivo);
    }

    [Fact]
    public async Task InicioDepoisDoFim_RecusaComValidacaoSemConsultarBanco()
    {
        var (_, repo, servico) = Montar();

        var erro = await Assert.ThrowsAsync<DomainException>(() =>
            servico.ListarAsync(Dia.AddDays(1), Dia, null, 1, 20, default));

        Assert.Equal(TipoErro.Validacao, erro.Tipo);
        Assert.Equal("Data inicial maior que a data final.", erro.Message);
        Assert.Equal(0, repo.Listagens);
    }

    [Fact]
    public async Task InicioIgualAoFim_Aceita()
    {
        var (_, repo, servico) = Montar();

        await servico.ListarAsync(Dia, Dia, null, 1, 20, default);

        Assert.Equal(1, repo.Listagens);
    }

    [Fact]
    public async Task RepassaClienteEPaginacaoAoRepositorio()
    {
        var (_, repo, servico) = Montar();

        await servico.ListarAsync(null, null, 7, 2, 50, default);

        Assert.Equal(7, repo.UltimoCodCliente);
        Assert.Equal(2, repo.UltimaPagina);
        Assert.Equal(50, repo.UltimoTamanho);
    }
}
