namespace Vendas.Api.Errors;

public enum TipoErro { Validacao, NaoEncontrado, Conflito }

public class DomainException(TipoErro tipo, string mensagem) : Exception(mensagem)
{
    public TipoErro Tipo { get; } = tipo;
}
