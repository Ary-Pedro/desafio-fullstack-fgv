using Vendas.Api.Errors;

namespace Vendas.Api.Models;

// Dia de venda é o dia de Brasília: um pedido das 23:30 pertence ao próprio dia, mesmo que em UTC já seja o seguinte.
public static class PeriodoBrasilia
{
    private static readonly TimeZoneInfo Fuso = TimeZoneInfo.FindSystemTimeZoneById("America/Sao_Paulo");

    public static void Validar(DateOnly? dataInicio, DateOnly? dataFim)
    {
        if (dataInicio > dataFim)
            throw new DomainException(TipoErro.Validacao, "Data inicial maior que a data final.");
    }

    // Início inclusivo e fim exclusivo em meia-noite de Brasília. Null nos extremos do calendário, sem estourar DateTimeOffset.
    public static (DateTimeOffset? Inicio, DateTimeOffset? FimExclusivo) Intervalo(DateOnly? dataInicio, DateOnly? dataFim)
    {
        Validar(dataInicio, dataFim);
        var inicio = dataInicio is { } i && i != DateOnly.MinValue ? Meia(i) : (DateTimeOffset?)null;
        var fimExclusivo = dataFim is { } f && f != DateOnly.MaxValue ? Meia(f.AddDays(1)) : (DateTimeOffset?)null;
        return (inicio, fimExclusivo);
    }

    public static DateOnly Dia(DateTimeOffset instante) =>
        DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(instante, Fuso).DateTime);

    private static DateTimeOffset Meia(DateOnly dia)
    {
        var local = dia.ToDateTime(TimeOnly.MinValue);
        return new DateTimeOffset(local, Fuso.GetUtcOffset(local));
    }
}
