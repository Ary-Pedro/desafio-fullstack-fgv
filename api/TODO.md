# TODO da API

O que já foi entregue e o que falta.

## Versão 1 (o que o PDF pede)

- [x] Base do projeto e do banco
- [x] Clientes e produtos, com CNPJ único
- [x] Pedidos, com filtros e paginação
- [x] Itens, estoque e valor total
- [x] Validação pelo Swagger
- [x] Testes unitários e de integração
- [x] Revisão final e tag `v1.0.0`

## Extras

- [ ] Entrada de estoque
- [ ] Resumo de vendas por dia e produto
- [ ] Tag `v1.1.0`

## Melhorias

- [ ] Paginar e buscar produtos e clientes por nome (hoje as listas vêm inteiras)
- [ ] Com a busca por nome na API, usar collation que ignore acentos (ex.: `Latin1_General_100_CI_AI`)
- [ ] Avaliar `READ_COMMITTED_SNAPSHOT` se houver muitos usuários ao mesmo tempo, para as leituras não esperarem as gravações
- [ ] Teste mutante (Stryker) nas regras críticas: estoque, total do pedido e CNPJ
