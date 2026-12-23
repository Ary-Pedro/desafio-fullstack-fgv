# Arquitetura da API

## Escolhas

- **.NET 10.** O enunciado pede ASP.NET Core 8 ou superior, e esta é a versão LTS atual.
- **Camadas: Controllers, Services, Repositories, Models e Dtos.** O enunciado pede MVC ou camadas com esses nomes.
- **Dapper, com SQL escrito à mão e parâmetros.** O enunciado exige Dapper.
- **SQL Server LocalDB.** O enunciado exige SQL Server, e este roda na própria máquina, sem servidor para instalar. Outro servidor entra por `ConnectionStrings__Vendas`.
- **Estoque baixa quando o item entra no pedido e volta quando sai.** O enunciado não tem "finalizar pedido". Assim, a mesma unidade não é vendida duas vezes.
- **`ValorTotal` calculado no back.** O navegador não define o total.
- **Banco criado ao iniciar, só em desenvolvimento.** Assim, o projeto roda sem preparo. Em produção seria um passo separado.
- **Criação do banco sem biblioteca.** `Data/BancoInicializador` conecta em `master`, cria o banco com `QUOTENAME` e aplica `db/schema.sql` só se a tabela `Cliente` não existir. O script é copiado para a saída do build.
- **Microsoft.Data.SqlClient 7.1.2, não 8.0.0.** A 8.0.0 traz `Microsoft.Bcl.Cryptography` 10.0.15, com alerta NU1903 que quebra o "0 avisos". Trocar quando o alerta for corrigido.
- **Swagger com o documento do ASP.NET.** `Swashbuckle.AspNetCore.SwaggerUI` lê `/openapi/v1.json` (Microsoft.AspNetCore.OpenApi). Sem Swashbuckle.SwaggerGen, para não duplicar a geração.
- **Erros em um único `IExceptionHandler`.** `DomainException` vira 400, 404 ou 409; deadlock (1205) vira 409; o resto vira 500 genérico com log. Sem Result genérico.
- **Modelo oficial `dotnet new`, sem template de terceiros.** Os que usam Dapper estão em .NET sem suporte, e os demais usam Entity Framework.
- **Licença MIT ou Apache 2.0** para qualquer pacote adotado.

## Descartados

- **Redis, cache, CQRS e mensageria.** Nenhum requisito pede.
- **Entity Framework.** O enunciado pede Dapper.
- **FluentValidation e DbUp.** A validação nativa basta, e há um único script de banco.
- **Dapper.Contrib.** Esconde o SQL e está parado desde 2020.
- **MediatR, AutoMapper e FluentAssertions.** Não são necessários e passaram a ter licença comercial.
- **Aspire, ABP e boilerplates prontos.** Trazem peso que o teste não pede.
- **Result genérico e UnitOfWork.** Fora do escopo do planejamento.

## Estrutura de pastas

```
api/
├── Vendas.slnx              solução (pasta "Documentos" com os .md)
├── Directory.Build.props    avisos tratados como erro
├── README.md
├── ARQUITETURA.md
├── TODO.md
├── db/
│   └── schema.sql           tabelas, chaves e índices
└── Vendas.Api/
    ├── Controllers/         rotas HTTP
    ├── Services/            regras de uso
    ├── Repositories/        acesso ao banco com Dapper
    ├── Models/              entidades e regras de negócio
    ├── Dtos/                formatos de entrada e saída
    ├── Data/                conexão e criação do banco
    ├── Errors/              DomainException e tratamento para ProblemDetails
    ├── Vendas.Api.csproj
    ├── Vendas.Api.http      chamadas de teste
    ├── appsettings.json
    ├── appsettings.Development.json
    ├── Program.cs
    └── Properties/
        └── launchSettings.json   porta 5080; perfil verificacao aponta para VendasPortao
```
