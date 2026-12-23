using Microsoft.AspNetCore.Mvc.ModelBinding;
using Vendas.Api.Models;

namespace Vendas.Api.Controllers;

// Datas dos filtros: dd/mm/aaaa ou aaaa-mm-dd. O binder padrão de DateOnly depende da cultura da máquina.
public class DataDoFiltroBinder : IModelBinder
{
    public Task BindModelAsync(ModelBindingContext contexto)
    {
        var texto = contexto.ValueProvider.GetValue(contexto.ModelName).FirstValue;
        if (string.IsNullOrEmpty(texto))
            contexto.Result = ModelBindingResult.Success(null);
        else if (FormatoData.Tentar(texto, out var data))
            contexto.Result = ModelBindingResult.Success(data);
        else
        {
            contexto.ModelState.AddModelError(contexto.ModelName, FormatoData.Mensagem);
            contexto.Result = ModelBindingResult.Failed();
        }
        return Task.CompletedTask;
    }
}
