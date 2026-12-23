using System.Collections.Concurrent;
using Microsoft.Extensions.Logging;

namespace Vendas.Api.Tests;

// Guarda o que a API registrou, para o teste conferir o log.
public sealed class ColetorDeLog : ILoggerProvider, ILogger
{
    private readonly ConcurrentQueue<string> _mensagens = new();
    public IReadOnlyCollection<string> Mensagens => _mensagens;

    public ILogger CreateLogger(string categoryName) => this;
    public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;
    public bool IsEnabled(LogLevel logLevel) => true;

    public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter) =>
        _mensagens.Enqueue($"{logLevel}: {formatter(state, exception)}");

    public void Dispose() { }
}
