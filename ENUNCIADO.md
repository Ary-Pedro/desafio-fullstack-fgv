# Teste Técnico

## Desenvolvedor Fullstack

### Objetivo

O objetivo deste teste é avaliar suas habilidades técnicas em desenvolvimento backend, frontend e banco de dados, boas práticas de código e consumo de APIs.

### Contexto de Aplicação

Uma loja realiza vendas de produtos por meio de um sistema interno.

João da Silva deseja realizar uma compra composta por 2 monitores e 1 teclado USB.

No momento da compra, o estoque da loja apresenta as seguintes quantidades disponíveis: 5 monitores e 0 teclados USB.

Para que um produto seja incluído no pedido, é necessário que a quantidade solicitada esteja disponível em estoque.

O vendedor pode adicionar quantos produtos desejar ao pedido, desde que, todos estejam disponíveis na quantidade requerida.

O sistema deve atualizar automaticamente o valor total do pedido sempre que um produto for incluído, removido ou quando houver alteração na quantidade ou no preço unitário dos produtos presentes no pedido.

Além disso, o sistema precisa tratar erros e exceções de forma clara para o usuário, exibindo mensagens informativas, solicitando confirmações em ações críticas e confirmando o sucesso ou falha das operações realizadas.

### Diagrama

*[Diagrama em imagem, com 4 tabelas e suas ligações. Transcrito abaixo como listas.]*

**Cliente**

- CodCliente (chave)
- CNPJ
- Nome
- Email
- DataCadastro

**Pedido**

- CodPedido (chave)
- CodCliente
- DataPedido
- ValorTotal

**Produto**

- CodProduto (chave)
- Nome
- Preco
- Estoque

**ItensPedido**

- CodPedido (chave)
- CodProduto (chave)
- Quantidade
- PrecoUnitario

**Ligações no diagrama:**

```mermaid
flowchart TD
    Cliente -->|1 para muitos| Pedido
    Pedido -->|1 para muitos| ItensPedido
    Produto -->|1 para muitos| ItensPedido
```

### Criação de tabelas e modelagem

- Crie as tabelas conforme o diagrama acima.
- Defina as chaves primárias e estrangeiras.
- Certifique-se para que o campo CNPJ da tabela Cliente seja único.

### Requisitos

Desenvolver um sistema de vendas para uma loja conforme especificidades acima utilizando ASP.NET Core, Next.js e banco de dados SQL Server.

Devem ser observados os requisitos abaixo:

### Estrutura de Projeto

- A API será desenvolvida em ASP.NET Core 8 ou superior.
- A API deverá seguir o padrão RESTFul.
- A arquitetura do projeto deve seguir o padrão MVC ou Camadas (Controllers, Services, Repositories, Models, DTOs).
- O código deve estar versionado em um repositório GitHub.
- A solução deve seguir boas práticas de desenvolvimento.

### Funcionalidades da Aplicação

A aplicação front-end será desenvolvida utilizando Next.js e deverá conter 5 telas principais:

1. Tela Inicial
   a. Exibe uma listagem de todos os pedidos já criados.
   b. Permite filtrar pedidos por data e cliente.
   c. Inclui um modal de criação de pedido, onde é possível informar o CNPJ de um cliente pré-cadastrado.
2. Tela de Pedido
   a. Lista todos os produtos disponíveis.
   b. Permite adicionar produtos ao pedido, desde que haja estoque disponível.
   c. O valor total do pedido deve estar sempre visível e atualizado dinamicamente conforme alterações nos itens.
3. Tela de Detalhamento do Pedido
   a. Exibe informações detalhadas de um pedido já criado.
4. Tela de Cadastro de Produtos
   a. Permite cadastrar novos produtos no sistema.
5. Tela de Cadastro de Clientes
   a. Permite cadastrar novos clientes no sistema.

### Requisitos Técnicos Obrigatórios

- Desenvolver utilizando Next.js.
- Utilizar hooks para gerenciamento de estado, garantindo que as informações na tela sejam atualizadas dinamicamente.
- Usar o App Router do Next.js, onde cada tela será uma rota única.
- Criar componentes reutilizáveis, como botões, inputs, modais, etc.

### Requisitos Técnicos Desejáveis

- Utilizar Tailwind CSS para estilização dos componentes.
- Criar uma camada de network reutilizável para requisições.
- Aplicar máscaras de formatação em formulários e nos detalhes dos registros.

### Banco de Dados

- O banco de dados utilizado será o SQL Server.
- Utilize o Dapper para persistência e consulta dos dados.

### Entrega

- O código deve estar versionado e disponível em um repositório GitHub, GitLab ou Bitbucket público.
- Enviar o link do repositório com instruções de execução no arquivo README.md.
