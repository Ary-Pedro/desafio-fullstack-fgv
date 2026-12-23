# API

API REST em ASP.NET Core (.NET 10) para o sistema de vendas. Esta pasta contém a solução `Vendas.slnx`.

## Finalidade

Expor os cadastros, pedidos e itens do sistema por HTTP, com SQL Server e Dapper.

## Escopo

**Hoje**

- Projeto `Vendas.Api` compila.
- Sobe na porta 5080.
- Em desenvolvimento, publica o documento OpenAPI em `/openapi/v1.json`.
- Pastas `Controllers`, `Services`, `Repositories`, `Models` e `Dtos`, ainda vazias.

**Planejado** (ver [TODO.md](TODO.md))

- Rotas de clientes, produtos, pedidos e itens, com estoque e valor total.
- Banco SQL Server criado ao iniciar, em desenvolvimento.
- Entrada de estoque e resumo de vendas (funções extras).

**Fora do escopo**

- Login e controle de acesso.
- Cache, mensageria e Entity Framework.

## Como rodar

Pré-requisito: SDK do .NET 10 ou superior, ou Visual Studio 2026.

**Visual Studio**

1. Abra `api/Vendas.slnx`.
2. Aperte F5. O perfil `http` sobe a API em `http://localhost:5080`.

Nota: abra `api/Vendas.slnx` (não a pasta) e escolha o perfil `http`. Se a janela mostrar a porta 5000, o perfil não foi usado. A página inicial da API ainda não existe; acesse `/openapi/v1.json`.

**Terminal**

1. Na raiz do repositório, rode `dotnet build api/Vendas.slnx`.
2. Rode `dotnet run --project api/Vendas.Api`.
3. Abra `http://localhost:5080/openapi/v1.json`.

O banco SQL Server (LocalDB) ainda não é usado.

## Planejamento e entregas

- O que falta: [TODO.md](TODO.md).
- Escolhas técnicas e estrutura de pastas: [ARQUITETURA.md](ARQUITETURA.md).
