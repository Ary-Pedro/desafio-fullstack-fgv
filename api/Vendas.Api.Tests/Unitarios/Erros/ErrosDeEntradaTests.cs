using System.Text.Json;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Vendas.Api.Errors;

namespace Vendas.Api.Tests.Unitarios;

public class ErrosDeEntradaTests
{
    [Theory]
    [InlineData("$.preco", "preco")]
    [InlineData("Preco", "preco")]
    [InlineData("PrecoUnitario", "precoUnitario")]
    public void NomeDoCampo_UsaNomeEnviadoPeloCliente(string chave, string esperado) =>
        Assert.Equal(esperado, ErrosDeEntrada.NomeDoCampo(chave));

    [Fact]
    public void ErroDeTipoNoJson_ViraValorInvalidoComNomeDoCampo()
    {
        var erro = new ModelError("The JSON value could not be converted to System.Int32.");

        Assert.Equal("Valor inválido no campo estoque.", ErrosDeEntrada.Mensagem("$.estoque", erro));
    }

    [Fact]
    public void CnpjComoNumero_PedeTextoEntreAspas()
    {
        var erro = new ModelError("The JSON value could not be converted to System.String.");

        Assert.Equal("Envie o CNPJ como texto, entre aspas.", ErrosDeEntrada.Mensagem("$.cnpj", erro));
    }

    [Fact]
    public void SintaxeQuebradaDentroDeUmCampo_PedeJsonValido()
    {
        // O ASP.NET aponta o campo onde a leitura parou, mas o problema é o JSON mal escrito.
        var erro = new ModelError("Expected depth to be zero at the end of the JSON payload.");

        Assert.Equal("O corpo da requisição não é um JSON válido.", ErrosDeEntrada.Mensagem("$.nome", erro));
    }

    [Fact]
    public void JsonMalformado_TemChaveVaziaEMensagemPropria()
    {
        var erro = new ModelError(new JsonException());

        Assert.Equal("O corpo da requisição não é um JSON válido.", ErrosDeEntrada.Mensagem("", erro));
    }

    [Fact]
    public void CorpoVazioNaChaveVazia_TemMensagemEmPortugues()
    {
        var erro = new ModelError(ErrosDeEntrada.MensagemCorpoVazio);

        Assert.Equal("Envie o corpo da requisição em JSON.", ErrosDeEntrada.Mensagem("", erro));
    }

    [Fact]
    public void MensagemDeAtributoDeValidacao_EhMantida()
    {
        var erro = new ModelError("Nome é obrigatório.");

        Assert.Equal("Nome é obrigatório.", ErrosDeEntrada.Mensagem("Nome", erro));
    }

    [Fact]
    public void CorpoAusente_TemMensagemEmPortugues()
    {
        var erro = new ModelError("The request field is required.");

        Assert.Equal("Envie o corpo da requisição em JSON.", ErrosDeEntrada.Mensagem("request", erro));
    }

    [Fact]
    public void Traduzir_DescartaChaveRequestQuandoHaErroDeCampo()
    {
        var estado = new ModelStateDictionary();
        estado.AddModelError("$.preco", "The JSON value could not be converted to System.Decimal.");
        estado.AddModelError("request", "The request field is required.");

        var traduzido = ErrosDeEntrada.Traduzir(estado);

        var chave = Assert.Single(traduzido.Keys);
        Assert.Equal("preco", chave);
        Assert.Equal("Valor inválido no campo preco.", traduzido["preco"]!.Errors.Single().ErrorMessage);
    }

    [Fact]
    public void Traduzir_CorpoAusenteSozinho_FicaSobChaveCorpo()
    {
        var estado = new ModelStateDictionary();
        estado.AddModelError("request", "The request field is required.");

        var traduzido = ErrosDeEntrada.Traduzir(estado);

        Assert.Equal("Envie o corpo da requisição em JSON.", traduzido["corpo"]!.Errors.Single().ErrorMessage);
    }
}
