# API

Rotas, banco, publicação e testes da API. Para rodar o projeto, siga o [README principal](../README.md). O motivo de cada escolha está na [arquitetura da API](ARQUITETURA.md).

## Rotas

| Rota | O que faz |
|---|---|
| `GET /api/clientes` | Lista os clientes, com busca por nome ou CNPJ |
| `POST /api/clientes` | Cadastra um cliente |
| `GET /api/clientes/{id}` | Mostra um cliente |
| `GET /api/produtos` | Lista os produtos com o estoque atual, com busca por nome |
| `POST /api/produtos` | Cadastra um produto |
| `GET /api/produtos/{id}` | Mostra um produto com o estoque atual |
| `POST /api/produtos/{id}/estoque` | Dá entrada de unidades no estoque |
| `GET /api/pedidos` | Lista os pedidos, com filtro por período e cliente |
| `POST /api/pedidos` | Abre um pedido pelo CNPJ do cliente |
| `GET /api/pedidos/{id}` | Mostra um pedido com os itens e o total |
| `POST /api/pedidos/{id}/itens` | Inclui um item e baixa o estoque |
| `PUT /api/pedidos/{id}/itens/{codProduto}` | Altera a quantidade ou o preço de um item |
| `DELETE /api/pedidos/{id}/itens/{codProduto}` | Remove um item e devolve a quantidade ao estoque |
| `POST /api/relatorios/vendas-diarias` | Gera o resumo de vendas de um período |
| `GET /api/relatorios/vendas-diarias` | Consulta o resumo já gerado |
| `GET /health` | Informa se a API está no ar |

Os campos e as respostas de cada rota estão no Swagger, em `/swagger`, que fica ligado em todos os ambientes. O visual dele fica em `Vendas.Api/wwwroot/swagger-ui/tema.css`.

## Banco de dados

As tabelas estão em `db/schema.sql`. Em desenvolvimento, a API cria o banco e roda esse script sozinha.

Para usar outro SQL Server, defina a variável `ConnectionStrings__Vendas`.

Para criar o banco à mão, são dois passos, porque o script cria só as tabelas. Sem o nome do banco no segundo comando, elas iriam parar no `master`. Na pasta raiz, com o nome do seu servidor:

```
sqlcmd -S SERVIDOR -E -Q "CREATE DATABASE Vendas"
sqlcmd -S SERVIDOR -E -d Vendas -i api/db/schema.sql
```

O `-E` entra com o usuário do Windows; para usuário e senha, troque por `-U` e `-P`. Depois, defina `Banco__CriarAoIniciar=false`.

## Publicar

Fora do desenvolvimento, a API não cria o banco. Antes de publicar, crie um banco vazio na hospedagem e rode `db/schema.sql` dentro dele. A configuração vem de variáveis de ambiente:

| Variável | Para quê |
|---|---|
| `ConnectionStrings__Vendas` | Conexão com o SQL Server (obrigatória) |
| `Cors__Origem` | Endereço do front, sem barra no final (obrigatória) |

Para hospedagens que sobem contêiner há o [Dockerfile](Dockerfile), que usa a porta 8080 e tem a pasta `api` como contexto. A API não tem login: quem souber o endereço consegue gravar dados.

## Testes

O projeto `Vendas.Api.Tests` tem duas pastas: `Unitarios`, sem banco, e `Integracao`, que sobe a API em memória e cria um banco `VendasTeste_*` no LocalDB, apagado no fim.

```
dotnet test api/Vendas.slnx
```

No Visual Studio, use o Gerenciador de Testes. Os comandos de cobertura estão no [README principal](../README.md).
