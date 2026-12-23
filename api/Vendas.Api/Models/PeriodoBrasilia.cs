using Vendas.Api.Errors;

namespace Vendas.Api.Models;

// O dia da venda segue o horário de Brasília.
// Um pedido feito às 23:30 conta naquele dia, mesmo que em UTC já seja o dia seguinte.
public static class PeriodoBrasilia
{
    private static readonly TimeZoneInfo Fuso = TimeZoneInfo.FindSystemTimeZoneById("America/Sao_Paulo");

    public static void Validar(DateOnly? dataInicio, DateOnly? dataFim)
    {
        if (dataInicio > dataFim)
            throw new DomainException(TipoErro.Validacao, "Data inicial maior que a data final.");
    }

    // Vai da meia-noite do primeiro dia até a meia-noite seguinte ao último, que já não entra no período.
    // Devolve null, que significa sem limite, quando não há data ou quando ela é a menor ou a maior que existe.
    public static (DateTimeOffset? Inicio, DateTimeOffset? FimExclusivo) Intervalo(DateOnly? dataInicio, DateOnly? dataFim)
    {
        Validar(dataInicio, dataFim);
        var inicio = dataInicio is { } i && i != DateOnly.MinValue ? MeiaNoiteEmBrasilia(i) : (DateTimeOffset?)null;
        var fimExclusivo = dataFim is { } f && f != DateOnly.MaxValue ? MeiaNoiteEmBrasilia(f.AddDays(1)) : (DateTimeOffset?)null;
        return (inicio, fimExclusivo);
    }

    public static DateOnly Dia(DateTimeOffset instante) =>
        DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(instante, Fuso).DateTime);

    private static DateTimeOffset MeiaNoiteEmBrasilia(DateOnly dia)
    {
        var local = dia.ToDateTime(TimeOnly.MinValue);
        return new DateTimeOffset(local, Fuso.GetUtcOffset(local));
    }
}
