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

## Banco de dados

```mermaid
flowchart TD
    Cliente -->|1 para muitos| Pedido
    Pedido -->|1 para muitos| ItensPedido
    Produto -->|1 para muitos| ItensPedido
```

São as quatro tabelas do enunciado. O CNPJ do cliente é único, e a chave de `ItensPedido` junta pedido e produto, então o mesmo produto aparece uma vez só em cada pedido. O item guarda o próprio preço, que começa igual ao do produto e pode ser negociado.

Há uma tabela a mais, `RelVendaDiaria`, que não é do enunciado: ela guarda o [resumo de vendas](#resumo-de-vendas).

## Ambientes

O `appsettings.json` só tem o que vale em qualquer ambiente. O que é da máquina de quem programa (LocalDB, criação do banco e endereço do front) fica no `appsettings.Development.json`. Em produção, esses valores vêm de variáveis de ambiente.

Assim, nenhum valor local chega à produção por engano: sem o endereço do front a API não sobe, e sem a conexão com o banco ela não lê nem grava nada. A comparação dos ambientes está no [README principal](../README.md#ambientes).

O Swagger fica ligado também em produção, para que qualquer pessoa consiga testar a API. Ele não abre nenhum acesso novo: a API não tem login, e as rotas já respondem sem ele.

## Estoque e pedidos

O estoque baixa quando um item entra no pedido e volta quando sai. Como não existe a etapa de finalizar o pedido, isso impede vender a mesma unidade duas vezes.

Abrir um pedido e alterar um item seguem a mesma regra: tudo é gravado em uma transação, e a resposta é lida antes de confirmá-la. Se algo falhar, nada fica gravado. Na alteração de item, o pedido e o produto ficam travados até o fim, e o estoque só baixa se houver saldo, então duas pessoas pedindo a última unidade resultam em uma venda e um aviso. O estoque dos outros itens do pedido é lido sem esperar por ninguém, porque só aparece na tela. Assim, dois pedidos com os mesmos produtos não travam um ao outro.

O valor total é sempre calculado no servidor. Um valor acima do limite do sistema (preço, quantidade ou total) é recusado com uma mensagem clara e registrado no log. Os limites de entrada ficam em um só lugar, `Models/Limites.cs`.

## Busca e paginação

Pedidos, clientes e produtos vêm em páginas. A busca por nome ignora acentos e maiúsculas, e os caracteres especiais digitados são procurados como texto, sem virar curinga.

## Entrada de estoque

`POST /api/produtos/{id}/estoque` soma unidades em um único comando no banco, então duas entradas ao mesmo tempo não se perdem. A soma não passa do estoque máximo. Esse teto vale só para a entrada: as unidades de um item removido sempre voltam, mesmo que o estoque passe dele.

## Resumo de vendas

É um pequeno ETL: lê os itens dos pedidos do período, soma quantidade e valor por dia e produto e regrava a tabela `RelVendaDiaria`, tudo em uma transação. Gerar o mesmo período de novo não duplica linhas. A consulta mostra a última geração: se os pedidos mudaram depois, é preciso gerar outra vez. Ele roda quando é pedido, porque o LocalDB não tem agendador (SQL Server Agent).

```mermaid
flowchart TD
    A[Pedidos e itens do período] --> B[Soma por dia e produto]
    B --> C[(RelVendaDiaria)]
    C --> D[GET /api/relatorios/vendas-diarias]
```

## Entradas inválidas

Cada campo recusado volta em `errors` com uma mensagem em português; os erros de negócio voltam em `detail`. Número enviado como texto (ou o contrário) é recusado, e as datas dos filtros são aceitas como `dd/mm/aaaa` ou `aaaa-mm-dd`. As respostas usam sempre `aaaa-mm-dd`.

## Testes

As regras de cada entidade e dos serviços são testadas sem banco, com repositórios falsos. As consultas, as transações e a disputa de estoque são testadas contra o SQL Server, porque um banco em memória não reproduz o SQL Server.

## Outras escolhas

- O CNPJ é guardado sem máscara, com índice único, e aceita o formato alfanumérico de 2026.
- O filtro por data considera o fuso de São Paulo, para o pedido não mudar de dia por causa do UTC.
- A versão do `Microsoft.Data.SqlClient` é a 7.1.2 porque a 8.0.0 traz uma dependência com alerta de segurança.
- Bancos criados pela API usam `READ_COMMITTED_SNAPSHOT`, para as leituras não esperarem as gravações. Um banco que já existia não é alterado.
- A abertura da conexão é repetida até três vezes quando o LocalDB está subindo. Só a abertura se repete, então nada é gravado duas vezes.
- Não há Entity Framework, cache nem mensageria: nenhum requisito pede.
