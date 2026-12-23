using Microsoft.AspNetCore.Mvc.ModelBinding;
using Vendas.Api.Models;

namespace Vendas.Api.Controllers;

// Lê as datas dos filtros em dd/mm/aaaa ou aaaa-mm-dd.
// Sem isto, o ASP.NET leria no padrão americano: 03/04/2026 viraria 4 de março.
public class DataDoFiltroBinder : IModelBinder
{
    public Task BindModelAsync(ModelBindingContext contexto)
    {
        var texto = contexto.ValueProvider.GetValue(contexto.ModelName).FirstValue;
        var vazia = string.IsNullOrEmpty(texto);
        if (vazia && !contexto.ModelMetadata.IsRequired)
            contexto.Result = ModelBindingResult.Success(null);
        else if (FormatoData.Tentar(texto, out var data))
            contexto.Result = ModelBindingResult.Success(data);
        else
        {
            // Usa FieldName porque ModelName vem vazio quando o parâmetro não é enviado.
            contexto.ModelState.AddModelError(contexto.FieldName, vazia ? $"Informe {contexto.FieldName}." : FormatoData.Mensagem);
            contexto.Result = ModelBindingResult.Failed();
        }
        return Task.CompletedTask;
    }
}
