namespace Vendas.Api.Errors;

public enum TipoErro { Validacao, NaoEncontrado, Conflito }

public class DomainException(TipoErro tipo, string mensagem, string? campo = null, string? limite = null) : Exception(mensagem)
{
    public TipoErro Tipo { get; } = tipo;
    public string? Campo { get; } = campo;
    public string? Limite { get; } = limite;
}
