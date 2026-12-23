using Xunit;

// Até 3 testes em paralelo. Cada coleção de integração tem seu próprio banco VendasTeste_*.
[assembly: CollectionBehavior(MaxParallelThreads = 3)]
