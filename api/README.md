# API

Como rodar a API. Os comandos são executados na pasta raiz do projeto; o passo a passo completo está no [README principal](../README.md). O desenho dela está em [ARQUITETURA.md](ARQUITETURA.md).

## Pelo Visual Studio

Abra o arquivo `api/Vendas.slnx` (o arquivo, não a pasta), escolha o perfil `http` e aperte F5. É preciso o Visual Studio 2026: o 2022 não compila .NET 10.

## Pelo terminal

```
dotnet run --project api/Vendas.Api
```

A API responde em `http://localhost:5080`, e o Swagger, em `/swagger`, permite testar cada rota. O visual dele fica em `Vendas.Api/wwwroot/swagger-ui/tema.css`.

## Banco de dados

Em desenvolvimento, o banco `Vendas` é criado no LocalDB na primeira execução, a partir de `db/schema.sql`. O LocalDB se desliga quando fica ocioso, então a primeira requisição depois de um tempo parado pode demorar alguns segundos.

Para usar outro SQL Server, defina `ConnectionStrings__Vendas`. Para criar o banco à mão, rode o script e defina `Banco__CriarAoIniciar=false`.

## Publicar

Fora do desenvolvimento, a API não cria o banco: rode `db/schema.sql` no SQL Server da hospedagem antes. A configuração vem de variáveis de ambiente:

| Variável | Para quê |
|---|---|
| `ConnectionStrings__Vendas` | Conexão com o SQL Server |
| `Cors__Origem` | Endereço do front, sem barra no final |
| `Swagger__Habilitado` | `true` para publicar também o Swagger |

Para hospedagens que sobem contêiner há o [Dockerfile](Dockerfile), que usa a porta 8080 e tem a pasta `api` como contexto. A API não tem login: quem souber o endereço consegue gravar dados.

## Testes

O projeto `Vendas.Api.Tests` tem duas pastas: `Unitarios`, sem banco, e `Integracao`, que sobe a API em memória e cria um banco `VendasTeste_*` no LocalDB, apagado no fim.

```
dotnet test api/Vendas.slnx
```

No Visual Studio, use o Gerenciador de Testes. Os comandos de cobertura estão no [README principal](../README.md).
