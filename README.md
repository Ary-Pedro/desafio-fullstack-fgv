# Sistema de Vendas

Sistema de vendas com cadastro de clientes e produtos, pedidos e controle de estoque. A API é em ASP.NET Core com SQL Server e Dapper; o front é em Next.js.

Este é um projeto de candidatura. Não é um sistema oficial da FGV Conhecimento. O enunciado original está em [ENUNCIADO.md](ENUNCIADO.md).

## Pastas

- [`api/`](api/README.md): API REST em ASP.NET Core. Regras de negócio, banco e estoque. Abra `api/Vendas.slnx` no Visual Studio.
- [`web/`](web/README.md): interface em Next.js App Router, com as cinco telas do sistema.

Cada pasta tem seu `README.md`, seu `ARQUITETURA.md` e seu `TODO.md`.

## Marcos

- **50%: pronto segundo o PDF.** Tudo o que o enunciado pede, com API, banco, front e repositório público.
- **100%: pronto segundo o planejamento.** Os 50% mais as funções extras planejadas: entrada de estoque, impressão, resumo de vendas, revisão de design, testes e fechamento.

Hoje a API tem a base (banco, erros, modelos e rotas no Swagger) e o detalhe do pedido. As demais rotas ainda respondem 500. O front é só a estrutura.

## Glossário

- **Cliente:** empresa identificada pelo CNPJ. Faz os pedidos.
- **Produto:** item vendido, com nome, preço e estoque.
- **Pedido:** compra de um Cliente, com data e valor total.
- **Item do pedido:** um Produto dentro de um Pedido, com quantidade e preço unitário.
- **Estoque:** quantidade disponível de um Produto.
- **Valor total:** soma dos subtotais dos itens de um Pedido.

## Contribuição

Todos os commits vão direto na `main`, pequenos e um por entrega.

```mermaid
flowchart TD
    A[Alteração] --> B{Verificação passou?}
    B -->|Sim| C[Commit na main]
    B -->|Não| A
```

### Commits

Padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/v1.0.0/): `tipo(escopo): o que muda`, em português e no presente. O escopo é `api` ou `web` e fica de fora quando a mudança vale para os dois.

| Tipo | Quando usar | Exemplo |
|---|---|---|
| `feat` | função nova | `feat(api): cria e lista pedidos` |
| `fix` | correção | `fix(web): corrige o total do pedido` |
| `docs` | documentação | `docs: explica como rodar o projeto` |
| `test` | testes | `test(api): cobre a regra de estoque` |
| `chore` | configuração e tarefas de apoio | `chore: cria os projetos` |

### Verificação antes do commit

- API: `dotnet build api/Vendas.slnx`
- Front: `npm --prefix web run lint` e `npm --prefix web run build`
