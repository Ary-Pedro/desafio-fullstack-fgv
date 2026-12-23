namespace Vendas.Api.Errors;

public enum TipoErro { Validacao, NaoEncontrado, Conflito }

// Erro de regra de negócio. O tipo define o status HTTP (em ErrosHandler), e campo e limite são gravados no log.
public class DomainException(TipoErro tipo, string mensagem, string? campo = null, string? limite = null) : Exception(mensagem)
{
    public TipoErro Tipo { get; } = tipo;
    public string? Campo { get; } = campo;
    public string? Limite { get; } = limite;
}
