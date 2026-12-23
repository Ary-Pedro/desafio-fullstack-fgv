# Sistema de Vendas

[![CI](https://github.com/Ary-Pedro/desafio-fullstack-fgv/actions/workflows/ci.yml/badge.svg)](https://github.com/Ary-Pedro/desafio-fullstack-fgv/actions/workflows/ci.yml)

Aplicação para uma empresa registrar clientes e produtos, abrir pedidos e controlar o estoque. É um projeto de candidatura, não um sistema oficial da FGV Conhecimento. O enunciado está em [ENUNCIADO.md](ENUNCIADO.md).

## Veja funcionando

O sistema está publicado. Dá para testar sem instalar nada:

| O que abrir | Endereço |
|---|---|
| **Sistema** | **[web-fgv.vercel.app](https://web-fgv.vercel.app)** |
| **API, pelo Swagger** | **[desafio-fullstack-fgv.tryasp.net/swagger](https://desafio-fullstack-fgv.tryasp.net/swagger/index.html)** |

É uma demonstração sem login, e qualquer pessoa pode ver e mudar o que está nela. Por isso, não cadastre dados reais.

## Como rodar

O projeto tem duas partes que ficam no ar ao mesmo tempo: a **API** (pasta `api`) e o **front** (pasta `web`). Escolha um dos dois jeitos de subir:

- **[Com Docker](#com-docker):** um comando sobe o banco, a API e o front.
- **[Sem Docker](#sem-docker-o-que-instalar):** pelo Visual Studio ou pelo terminal. É o melhor para programar, porque as mudanças no código aparecem na hora.

### Com Docker

Instale o [Docker Desktop](https://www.docker.com/products/docker-desktop/) e deixe-o aberto. Não é preciso ter .NET, Node.js nem SQL Server. [Baixe o projeto](#1-baixar-e-entrar-na-pasta-raiz) e, na pasta raiz, rode:

```
docker compose up --build
```

A primeira vez leva alguns minutos, porque baixa as imagens oficiais do SQL Server, do ASP.NET e do Node.js e cria o banco. Tudo está pronto quando `http://localhost:5080/swagger` abrir. Depois, abra `http://localhost:3000` e siga para os [fluxos principais](#4-percorrer-os-fluxos-principais).

Para parar, aperte **Ctrl+C**. Os dados continuam guardados. Para apagar também os dados, rode `docker compose down -v`.

### Sem Docker: o que instalar

- **Visual Studio 2026** com a carga de trabalho "ASP.NET e desenvolvimento Web". Ela traz o SDK do .NET 10 e o SQL Server LocalDB (confira se o componente "SQL Server Express LocalDB" está marcado). O Visual Studio 2022 não compila .NET 10.
- **Node.js 24**, para o front.
- **Git**, para baixar o projeto.

O LocalDB só existe no Windows; em outro sistema, use o Docker. Não é preciso criar banco nem rodar script: a API faz isso na primeira execução.

### 1. Baixar e entrar na pasta raiz

```
git clone https://github.com/Ary-Pedro/desafio-fullstack-fgv.git
cd desafio-fullstack-fgv
```

**Todos os comandos deste arquivo são executados nesta pasta**, a que contém `api`, `web` e este `README.md`. Não entre em `api` nem em `web`.

### 2. Subir a API

Ela vem antes do front, que depende dela.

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

10. O resumo por dia e produto é um extra, que o enunciado não pede, e não tem tela. No Swagger, abra **Resumo de vendas**: use `POST` para gerar o período e `GET` para consultar.

Vale experimentar também o que o sistema recusa: CNPJ repetido ou inválido, e quantidade acima do estoque.

### Se algo não funcionar

| Sintoma | O que fazer |
|---|---|
| A tela mostra erro ao carregar ou salvar | Confira se a API continua no ar em `http://localhost:5080/swagger` |
| "Address already in use" ou "port is already allocated" | Já há uma cópia rodando na porta 5080 ou 3000: feche-a |
| Erro de conexão com o banco, sem Docker | Rode `sqllocaldb start MSSQLLocalDB` e suba a API de novo |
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

## Ambientes

O mesmo código roda em três ambientes. Só a configuração muda:

| | Desenvolvimento | Testes | Produção |
|---|---|---|---|
| Para que serve | Programar na própria máquina | Conferir o sistema automaticamente, na máquina e no GitHub Actions | Publicar em uma hospedagem |
| Banco | `Vendas`, criado pela API no LocalDB ou no SQL Server do Docker | `VendasTeste_*` e `VendasE2E`, usados só pelos testes | SQL Server da hospedagem, criado antes como explica o [README da API](api/README.md#publicar) |
| Configuração | `appsettings.Development.json` e, com Docker, o [compose.yaml](compose.yaml) | A de desenvolvimento, com o banco trocado | Variáveis de ambiente |
| Front | Servidor de desenvolvimento ou, com Docker, build de produção | Build de produção no GitHub Actions | Build de produção |

O Visual Studio, o `dotnet run` e o `docker compose` já escolhem desenvolvimento. Sem essa escolha, feita pela variável `ASPNETCORE_ENVIRONMENT`, a API assume produção, que é a opção mais fechada.

Para publicar, veja o [README da API](api/README.md#publicar) e o [README do front](web/README.md#publicar).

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
