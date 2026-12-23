# Arquitetura da API

A API é escrita em ASP.NET Core (.NET 10) e guarda os dados no SQL Server.

## Camadas

```mermaid
flowchart TD
    A[Controllers: rotas HTTP] --> B[Services: regras de uso e transações]
    B --> C[Repositories: SQL com Dapper]
    C --> D[(SQL Server)]
    B --> E[Models: regras de cada entidade]
```

Os `Dtos` definem o que entra e o que sai, para que as entidades não sejam expostas. O acesso aos dados usa Dapper, com SQL escrito à mão e sempre parametrizado, como pede o enunciado.

Erros de negócio viram respostas `ProblemDetails` (400, 404 ou 409) em um único ponto, `Errors/ErrosHandler`. Qualquer outra falha responde 500 sem detalhes internos e fica registrada no log.

## Estoque e pedidos

O estoque baixa quando um item entra no pedido e volta quando sai. Como não existe a etapa de finalizar o pedido, isso impede vender a mesma unidade duas vezes.

Cada alteração de item grava estoque, item e total na mesma transação. O pedido e o produto ficam travados enquanto ela roda, e o estoque só baixa se houver saldo, então duas pessoas pedindo a última unidade resultam em uma venda e um aviso.

O valor total é sempre calculado no servidor. Um valor acima do limite do sistema (preço, quantidade ou total) é recusado com uma mensagem clara e registrado no log. Os limites de entrada ficam em um só lugar, `Models/Limites.cs`.

## Testes

As regras de cada entidade e dos serviços são testadas sem banco, com repositórios falsos. As consultas, as transações e a disputa de estoque são testadas contra o SQL Server, porque um banco em memória não reproduz o SQL Server.

## Outras escolhas

- O CNPJ é guardado sem máscara, com índice único, e aceita o formato alfanumérico de 2026.
- O filtro por data considera o fuso de São Paulo, para o pedido não mudar de dia por causa do UTC.
- A versão do `Microsoft.Data.SqlClient` é a 7.1.2 porque a 8.0.0 traz uma dependência com alerta de segurança.
- Não há Entity Framework, cache nem mensageria: nenhum requisito pede.
