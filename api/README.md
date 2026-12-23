# API

API REST em ASP.NET Core (.NET 10) para o sistema de vendas. Esta pasta contém a solução `Vendas.slnx`.

## Finalidade

Expor os cadastros, pedidos e itens do sistema por HTTP, com SQL Server e Dapper.

## Escopo

**Hoje**

- Base do projeto: banco criado ao iniciar (só em desenvolvimento), erros em `ProblemDetails`, modelos, DTOs e rotas no Swagger.
- Clientes e produtos: cadastrar e listar, com CNPJ único.
- Pedidos: abrir pelo CNPJ, listar com filtro de data e cliente, com paginação, e detalhar.
- Itens: incluir, alterar e remover, com controle de estoque e valor total recalculado no back.
- `GET /health` responde 200.

**Planejado** (ver [TODO.md](TODO.md))

- Entrada de estoque e resumo de vendas (funções extras).
- Testes automatizados e validação pelo Swagger (Portão).

**Fora do escopo**

- Login e controle de acesso.
- Cache, mensageria e Entity Framework.

## Como rodar

Pré-requisito: Visual Studio 2026 ou SDK do .NET 10 ou superior. O Visual Studio 2022 não compila .NET 10. O SQL Server LocalDB já vem com o Visual Studio.

**Visual Studio**

1. Abra `api/Vendas.slnx` (não a pasta).
2. Escolha o perfil `http` e aperte F5. A API sobe em `http://localhost:5080` e abre o Swagger em `/swagger`.
3. O banco `Vendas` é criado na primeira execução, com as tabelas de `db/schema.sql`.

**Terminal**

1. Na raiz do repositório, rode `dotnet build api/Vendas.slnx`.
2. Rode `dotnet run --project api/Vendas.Api`.
3. Abra `http://localhost:5080/swagger`.

**Outro SQL Server**

Defina `ConnectionStrings__Vendas` com a string de conexão antes de subir a API. O padrão é `Server=(localdb)\MSSQLLocalDB;Database=Vendas;Integrated Security=true;TrustServerCertificate=true;Connect Timeout=60`.

**Banco na mão**

`db/schema.sql` cria as tabelas. Para rodar sem a criação automática, defina `Banco__CriarAoIniciar=false`.

## Planejamento e entregas

- O que falta: [TODO.md](TODO.md).
- Escolhas técnicas e estrutura de pastas: [ARQUITETURA.md](ARQUITETURA.md).
