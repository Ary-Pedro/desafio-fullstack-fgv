# Arquitetura do front

O front usa Next.js 16 (App Router), TypeScript e Tailwind CSS.

## Organização

```mermaid
flowchart TD
    A[app: uma rota por tela] --> B[components/telas]
    B --> C[componentes de cada tela]
    C --> D[components/ui: peças reutilizáveis]
    B --> E[hooks: carregam e salvam os dados]
    E --> F[lib/api.ts: chamadas à API]
```

São as cinco telas do enunciado, cada uma com a sua rota:

| Tela | Rota |
|---|---|
| Pedidos: lista, filtros e o modal de novo pedido | `/` |
| Detalhe do pedido | `/pedidos/{id}` |
| Itens do pedido: incluir, alterar e remover | `/pedidos/{id}/editar` |
| Cadastro de cliente | `/clientes/novo` |
| Cadastro de produto, com a lista e a entrada de estoque | `/produtos/novo` |

O estado fica em hooks próprios, sem biblioteca de estado. As consultas partem todas de `useCarregar`, e as regras de edição ficam em `useEdicaoPedido` e `useEdicaoItem`. Não há biblioteca de componentes: eles são escritos no projeto, porque o enunciado pede componentes reutilizáveis. Os formulários usam React Hook Form com Zod, e os avisos, `sonner`.

## Uso

Na edição do pedido, a quantidade e o preço são salvos ao sair do campo ou com Enter. As alterações vão para a API uma por vez, em fila, e o que a pessoa digita durante um envio não se perde. Subtotal, total e estoque sempre vêm da API. O campo de quantidade só aceita números dentro do disponível, e a API valida de novo.

## Busca

A lista de clientes e a de produtos são buscadas na API enquanto a pessoa digita, uma página por vez. O filtro da lista de pedidos fica no endereço da página.

## Acessibilidade

A meta é WCAG 2.2 nível AA: tudo funciona pelo teclado, há um atalho para pular ao conteúdo e o total do pedido é anunciado quando muda. As telas são conferidas com axe nos testes de ponta a ponta.

## Testes

Os testes de componente conferem o que a pessoa vê e o que é enviado à API, com o `fetch` substituído. Os de ponta a ponta usam o front, a API e o banco de verdade. Os defeitos de tela corrigidos têm cenários em `e2e/testes/interface/regressoes.spec.ts` ou nos testes de componente. Na pipeline, os testes de ponta a ponta usam o build de produção.

## Visual

O sistema segue a identidade de `conhecimento.fgv.br`: azul-marinho `#002D4D` no cabeçalho e nas ações principais, turquesa `#01BFBF` apenas como filete (não tem contraste para texto) e a fonte Google Sans Flex.

As telas seguem o mesmo padrão: título no topo e conteúdo em cartões com borda fina. O menu marca a página atual. Os cadastros têm ilustrações do [unDraw](https://undraw.co/license), de uso livre, recoloridas para a marca.
