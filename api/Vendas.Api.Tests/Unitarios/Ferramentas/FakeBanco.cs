using System.Data;
using System.Data.Common;
using Vendas.Api.Data;
using Vendas.Api.Dtos;
using Vendas.Api.Errors;
using Vendas.Api.Models;
using Vendas.Api.Repositories;

namespace Vendas.Api.Tests.Unitarios;

// Banco falso em memória. Cada transação guarda uma cópia dos dados, para poder desfazer tudo se der erro.
public sealed class FakeBanco
{
    public static readonly DateTimeOffset Agora = new(2030, 6, 1, 10, 0, 0, TimeSpan.FromHours(-3));

    public Dictionary<int, ClienteResponse> Clientes { get; } = [];
    public Dictionary<int, Produto> Produtos { get; } = [];
    public Dictionary<int, PedidoFake> Pedidos { get; } = [];
    public List<ItemPedido> Itens { get; } = [];

    public int Transacoes { get; private set; }
    public int Commits { get; private set; }
    public int Rollbacks { get; private set; }

    private int _ultimoId;
    public int NovoId() => ++_ultimoId;

    public sealed record PedidoFake(int CodPedido, int CodCliente, DateTimeOffset DataPedido, decimal ValorTotal);

    private (Dictionary<int, ClienteResponse>, Dictionary<int, Produto>, Dictionary<int, PedidoFake>, List<ItemPedido>) _retrato = ([], [], [], []);

    internal void IniciarTransacao()
    {
        Transacoes++;
        _retrato = (new(Clientes), new(Produtos), new(Pedidos), Itens.Select(Copia).ToList());
    }

    internal void Confirmar() => Commits++;

    internal void Reverter()
    {
        Rollbacks++;
        Clientes.Clear(); foreach (var (k, v) in _retrato.Item1) Clientes[k] = v;
        Produtos.Clear(); foreach (var (k, v) in _retrato.Item2) Produtos[k] = v;
        Pedidos.Clear(); foreach (var (k, v) in _retrato.Item3) Pedidos[k] = v;
        Itens.Clear(); Itens.AddRange(_retrato.Item4);
    }

    internal static ItemPedido Copia(ItemPedido i) =>
        new() { CodPedido = i.CodPedido, CodProduto = i.CodProduto, Quantidade = i.Quantidade, PrecoUnitario = i.PrecoUnitario };
}

public sealed class FakeClienteRepository(FakeBanco banco) : IClienteRepository
{
    public Task<PaginaResponse<ClienteResponse>> ListarAsync(string? busca, int page, int pageSize, CancellationToken ct)
    {
        var filtrados = banco.Clientes.Values
            .Where(c => busca is null || c.Nome.Contains(busca, StringComparison.OrdinalIgnoreCase))
            .OrderBy(c => c.Nome).ThenBy(c => c.CodCliente).ToList();
        var itens = filtrados.Skip((page - 1) * pageSize).Take(pageSize).ToList();
        return Task.FromResult(new PaginaResponse<ClienteResponse>(itens, filtrados.Count, page, pageSize));
    }

    public Task<ClienteResponse?> ObterAsync(int codCliente, CancellationToken ct) =>
        Task.FromResult(banco.Clientes.TryGetValue(codCliente, out var c) ? c : null);

    public Task<ClienteResponse> InserirAsync(Cliente cliente, CancellationToken ct)
    {
        if (banco.Clientes.Values.Any(c => c.Cnpj == cliente.Cnpj))
            throw new DomainException(TipoErro.Conflito, "CNPJ já cadastrado.");
        var id = banco.NovoId();
        var resposta = new ClienteResponse(id, cliente.Cnpj, cliente.Nome, cliente.Email, FakeBanco.Agora);
        banco.Clientes[id] = resposta;
        return Task.FromResult(resposta);
    }
}

public sealed class FakeProdutoRepository(FakeBanco banco) : IProdutoRepository
{
    public Task<PaginaResponse<ProdutoResponse>> ListarAsync(string? busca, int page, int pageSize, CancellationToken ct)
    {
        var filtrados = banco.Produtos.Values
            .Where(p => busca is null || p.Nome.Contains(busca, StringComparison.OrdinalIgnoreCase))
            .OrderBy(p => p.Nome).ThenBy(p => p.CodProduto)
            .Select(p => new ProdutoResponse(p.CodProduto, p.Nome, p.Preco, p.Estoque)).ToList();
        var itens = filtrados.Skip((page - 1) * pageSize).Take(pageSize).ToList();
        return Task.FromResult(new PaginaResponse<ProdutoResponse>(itens, filtrados.Count, page, pageSize));
    }

    // Segue o mesmo limite do repositório real: não soma se passar de Limites.EstoqueMaximo.
    public Task<ProdutoResponse?> SomarEstoqueAsync(int codProduto, int quantidade, CancellationToken ct)
    {
        if (!banco.Produtos.TryGetValue(codProduto, out var p) || p.Estoque + quantidade > Limites.EstoqueMaximo)
            return Task.FromResult<ProdutoResponse?>(null);
        banco.Produtos[codProduto] = p with { Estoque = p.Estoque + quantidade };
        var atual = banco.Produtos[codProduto];
        return Task.FromResult<ProdutoResponse?>(new ProdutoResponse(atual.CodProduto, atual.Nome, atual.Preco, atual.Estoque));
    }

    public Task<ProdutoResponse?> ObterAsync(int codProduto, CancellationToken ct) =>
        Task.FromResult(banco.Produtos.TryGetValue(codProduto, out var p) ? new ProdutoResponse(p.CodProduto, p.Nome, p.Preco, p.Estoque) : null);

    public Task<ProdutoResponse> InserirAsync(Produto produto, CancellationToken ct)
    {
        var id = banco.NovoId();
        banco.Produtos[id] = produto with { CodProduto = id };
        return Task.FromResult(new ProdutoResponse(id, produto.Nome, produto.Preco, produto.Estoque));
    }
}

// Registra os argumentos da última listagem para o teste conferir o filtro.
public sealed class FakePedidoRepository(FakeBanco banco) : IPedidoRepository
{
    public int InseridosPorCnpj { get; private set; }
    public int? UltimoCodCliente { get; private set; }
    public DateTimeOffset? UltimoInicio { get; private set; }
    public DateTimeOffset? UltimoFimExclusivo { get; private set; }
    public int UltimoCodClienteFiltro { get; private set; }
    public int UltimaPagina { get; private set; }
    public int UltimoTamanho { get; private set; }
    public int Listagens { get; private set; }
    public Exception? FalhaAoLer { get; init; }

    public Task<int?> InserirPorCnpjAsync(DbTransaction tx, string cnpj, CancellationToken ct)
    {
        InseridosPorCnpj++;
        var cliente = banco.Clientes.Values.FirstOrDefault(c => c.Cnpj == cnpj);
        if (cliente is null)
            return Task.FromResult<int?>(null);
        var id = banco.NovoId();
        banco.Pedidos[id] = new FakeBanco.PedidoFake(id, cliente.CodCliente, FakeBanco.Agora, 0);
        return Task.FromResult<int?>(id);
    }

    public Task<PaginaResponse<PedidoResumoResponse>> ListarAsync(DateTimeOffset? inicio, DateTimeOffset? fimExclusivo,
        int? codCliente, int page, int pageSize, CancellationToken ct)
    {
        Listagens++;
        UltimoInicio = inicio;
        UltimoFimExclusivo = fimExclusivo;
        UltimoCodCliente = codCliente;
        UltimaPagina = page;
        UltimoTamanho = pageSize;
        return Task.FromResult(new PaginaResponse<PedidoResumoResponse>([], 0, page, pageSize));
    }

    public Task<PedidoResponse?> ObterAsync(int codPedido, CancellationToken ct) =>
        FalhaAoLer is null ? Task.FromResult(Montar(codPedido)) : throw FalhaAoLer;

    public Task<PedidoResponse?> ObterAsync(DbTransaction tx, int codPedido, CancellationToken ct) =>
        ObterAsync(codPedido, ct);

    internal PedidoResponse? Montar(int codPedido)
    {
        if (!banco.Pedidos.TryGetValue(codPedido, out var p))
            return null;
        var c = banco.Clientes[p.CodCliente];
        var itens = banco.Itens.Where(i => i.CodPedido == codPedido)
            .Select(i => new ItemResponse(i.CodProduto, banco.Produtos[i.CodProduto].Nome, i.Quantidade,
                i.PrecoUnitario, i.Subtotal, banco.Produtos[i.CodProduto].Estoque))
            .ToList();
        return new PedidoResponse(p.CodPedido, c, p.DataPedido, p.ValorTotal, itens);
    }
}

public sealed class FakeItemPedidoRepository(FakeBanco banco) : IItemPedidoRepository
{
    public Task<Pedido?> CarregarTravadoAsync(DbTransaction tx, int codPedido, CancellationToken ct)
    {
        if (!banco.Pedidos.ContainsKey(codPedido))
            return Task.FromResult<Pedido?>(null);
        var itens = banco.Itens.Where(i => i.CodPedido == codPedido).Select(FakeBanco.Copia);
        return Task.FromResult<Pedido?>(new Pedido(codPedido, itens));
    }

    public Task<Produto?> ObterProdutoAsync(DbTransaction tx, int codProduto, CancellationToken ct) =>
        Task.FromResult(banco.Produtos.TryGetValue(codProduto, out var p) ? p : null);

    public Task<bool> AjustarEstoqueAsync(DbTransaction tx, int codProduto, int diferenca, CancellationToken ct)
    {
        var p = banco.Produtos[codProduto];
        if (p.Estoque < diferenca)
            return Task.FromResult(false);
        banco.Produtos[codProduto] = p with { Estoque = p.Estoque - diferenca };
        return Task.FromResult(true);
    }

    public Task InserirItemAsync(DbTransaction tx, ItemPedido item, CancellationToken ct)
    {
        banco.Itens.Add(FakeBanco.Copia(item));
        return Task.CompletedTask;
    }

    public Task AtualizarItemAsync(DbTransaction tx, ItemPedido item, CancellationToken ct)
    {
        var atual = banco.Itens.Single(i => i.CodPedido == item.CodPedido && i.CodProduto == item.CodProduto);
        atual.Quantidade = item.Quantidade;
        atual.PrecoUnitario = item.PrecoUnitario;
        return Task.CompletedTask;
    }

    public Task RemoverItemAsync(DbTransaction tx, int codPedido, int codProduto, CancellationToken ct)
    {
        banco.Itens.RemoveAll(i => i.CodPedido == codPedido && i.CodProduto == codProduto);
        return Task.CompletedTask;
    }

    public Task AtualizarTotalAsync(DbTransaction tx, int codPedido, decimal valorTotal, CancellationToken ct)
    {
        var p = banco.Pedidos[codPedido];
        banco.Pedidos[codPedido] = p with { ValorTotal = valorTotal };
        return Task.CompletedTask;
    }
}

public sealed class FakeConexaoFabrica(FakeBanco banco) : IDbConnectionFactory
{
    public int Aberturas { get; private set; }

    public Task<DbConnection> OpenAsync(CancellationToken ct)
    {
        Aberturas++;
        DbConnection conexao = new FakeConexao(banco);
        conexao.Open();
        return Task.FromResult(conexao);
    }
}

public sealed class FakeConexao(FakeBanco banco) : DbConnection
{
    private ConnectionState _estado = ConnectionState.Closed;

    [System.Diagnostics.CodeAnalysis.AllowNull]
    public override string ConnectionString { get; set; } = "Fake";
    public override string Database => "Fake";
    public override string DataSource => "Fake";
    public override string ServerVersion => "Fake";
    public override ConnectionState State => _estado;

    public override void ChangeDatabase(string databaseName) { }
    public override void Close() => _estado = ConnectionState.Closed;
    public override void Open() => _estado = ConnectionState.Open;

    protected override DbTransaction BeginDbTransaction(IsolationLevel isolationLevel)
    {
        banco.IniciarTransacao();
        return new FakeTransacao(this, banco);
    }

    protected override DbCommand CreateDbCommand() =>
        throw new NotSupportedException("Os testes unitários não executam SQL.");
}

public sealed class FakeTransacao(DbConnection conexao, FakeBanco banco) : DbTransaction
{
    private bool _finalizada;

    protected override DbConnection DbConnection => conexao;
    public override IsolationLevel IsolationLevel => IsolationLevel.ReadCommitted;

    public override void Commit()
    {
        banco.Confirmar();
        _finalizada = true;
    }

    public override void Rollback()
    {
        banco.Reverter();
        _finalizada = true;
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing && !_finalizada)
            Rollback();
        base.Dispose(disposing);
    }
}
