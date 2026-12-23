# Sistema de Vendas

[![CI](https://github.com/Ary-Pedro/desafio-fullstack-fgv/actions/workflows/ci.yml/badge.svg)](https://github.com/Ary-Pedro/desafio-fullstack-fgv/actions/workflows/ci.yml)

Aplicação para uma empresa registrar clientes e produtos, abrir pedidos e controlar o estoque. É um projeto de candidatura, não um sistema oficial da FGV Conhecimento. O pedido original está em [ENUNCIADO.md](ENUNCIADO.md).

## Como rodar

O projeto tem duas partes que ficam no ar ao mesmo tempo: a **API** (pasta `api`) e o **front** (pasta `web`). Suba a API primeiro.

### O que instalar

- **Visual Studio 2026** com a carga de trabalho "ASP.NET e desenvolvimento Web". Ela traz o SDK do .NET 10 e o SQL Server LocalDB (confira se o componente "SQL Server Express LocalDB" está marcado). O Visual Studio 2022 não compila .NET 10.
- **Node.js 24**, para o front.
- **Git**, para baixar o projeto.

O LocalDB só existe no Windows. Não é preciso criar banco nem rodar script: a API faz isso na primeira execução.

### 1. Baixar e entrar na pasta raiz

```
git clone https://github.com/Ary-Pedro/desafio-fullstack-fgv.git
cd desafio-fullstack-fgv
```

**Todos os comandos deste arquivo são executados nesta pasta**, a que contém `api`, `web` e este `README.md`. Não entre em `api` nem em `web`.

### 2. Subir a API

**Pelo Visual Studio:**

1. Em "Abrir um projeto ou solução", escolha o arquivo `api\Vendas.slnx` (o arquivo, não a pasta).
2. Na barra superior, deixe o perfil `http` selecionado.
3. Aperte **F5** e aguarde o navegador abrir o Swagger.

**Ou pelo terminal:**

```
dotnet run --project api/Vendas.Api
```

A API está pronta quando `http://localhost:5080/swagger` abrir. Na primeira vez pode levar alguns segundos, porque o banco `Vendas` é criado. Deixe o Visual Studio ou o terminal aberto.

### 3. Subir o front

Abra **outro terminal** e volte à pasta raiz (`cd caminho\ate\desafio-fullstack-fgv`):

```
npm --prefix web install
npm --prefix web run dev
```

O `install` só é necessário na primeira vez. Abra `http://localhost:3000`.

### 4. Percorrer os fluxos principais

O banco começa vazio, então siga esta ordem.

**Cadastrar**

1. No menu, abra **Produtos** e cadastre um produto com nome, preço e estoque.
2. Abra **Clientes** e cadastre um cliente. O CNPJ precisa ser válido; para testar, use `11.222.333/0001-81`.

**Fazer um pedido**

3. Abra **Pedidos** e clique em **Novo pedido**. Informe o CNPJ do cliente e clique em **Abrir pedido**.
4. Procure o produto pelo nome, escolha a quantidade e clique em **Adicionar**. O estoque do produto diminui.
5. Para mudar a quantidade ou o preço de um item, altere o campo. A alteração é salva ao sair dele, ao apertar Enter ou no botão **Salvar**.
6. Para tirar um item, clique em **Remover** e confirme. A quantidade volta ao estoque.

**Consultar**

7. Em **Pedidos**, filtre por data ou por cliente. O endereço da página guarda o filtro, então dá para recarregar ou enviar o link.
8. Clique em um pedido para ver os detalhes. O botão **Imprimir** gera uma folha sem o menu.

**Repor o estoque**

9. Em **Produtos**, na parte **Entrada de estoque**, procure o produto, digite quantas unidades chegaram e clique em **Dar entrada**.

**Gerar o resumo de vendas**

10. O resumo por dia e produto não tem tela. No Swagger, abra **Resumo de vendas**: use `POST` para gerar o período e `GET` para consultar.

Vale experimentar também o que o sistema recusa: CNPJ repetido ou inválido, e quantidade acima do estoque.

### Se algo não funcionar

| Sintoma | O que fazer |
|---|---|
| A tela mostra erro ao carregar ou salvar | Confira se a API continua no ar em `http://localhost:5080/swagger` |
| "Address already in use" | Já há uma cópia rodando na porta 5080 ou 3000: feche-a |
| Erro de conexão com o banco | Rode `sqllocaldb start MSSQLLocalDB` e suba a API de novo |
| Primeira resposta lenta | Normal: o LocalDB se desliga quando fica parado |

Para mudar a configuração (outro SQL Server, outro endereço da API), veja o [README da API](api/README.md) e o [README do front](web/README.md).

## Rodar os testes

Também na pasta raiz. Os testes precisam do LocalDB e usam bancos próprios, apagados ou recriados por eles; o banco `Vendas` não é tocado.

```
dotnet test api/Vendas.slnx
npm --prefix web test
```

Os testes de ponta a ponta (E2E) abrem um navegador sem janela e sobem a API e o front sozinhos. **Pare antes** a API e o front que estiverem rodando.

```
npm --prefix web run test:e2e:instalar
npm --prefix web run test:e2e
```

O primeiro comando só é necessário uma vez: ele baixa o navegador.

Para ver a cobertura:

```
dotnet test api/Vendas.slnx --collect:"XPlat Code Coverage" --settings api/coverlet.runsettings
npm --prefix web run test:cobertura
```

A cada push, o GitHub Actions roda o build, o lint e todos os testes ([ci.yml](.github/workflows/ci.yml)). O resultado aparece na aba **Actions** do repositório.

## Como o projeto está montado

A pasta `api` guarda as regras de negócio e o banco; a pasta `web`, as telas. As duas conversam por HTTP. Os detalhes estão na [arquitetura da API](api/ARQUITETURA.md) e na [arquitetura do front](web/ARQUITETURA.md).

```mermaid
flowchart TD
    A[Navegador] --> B[Front em Next.js]
    B -->|HTTP e JSON| C[API em ASP.NET Core]
    C -->|Dapper| D[(SQL Server)]
```

## Vocabulário

Um **cliente** é uma empresa identificada pelo CNPJ. Ele faz **pedidos**, e cada pedido tem **itens**: um produto, a quantidade e o preço unitário. O **valor total** do pedido é a soma dos itens, e o **estoque** é o que ainda resta de cada produto.

## Commits

Os commits vão direto na `main`, no padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/v1.0.0/), em português: `feat(api): cria e lista pedidos`.
