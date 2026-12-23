# Arquitetura do front

O front usa Next.js 16 (App Router), TypeScript e Tailwind CSS.

## Organização

```mermaid
flowchart TD
    A[app: uma rota por tela] --> B[components/telas]
    B --> C[componentes de cada tela]
    C --> D[components/ui: peças reutilizáveis]
    B --> E[hooks: carregam os dados]
    E --> F[lib/api.ts: chamadas à API]
```

As telas são cinco: lista de pedidos, detalhe, itens do pedido, cadastro de cliente e cadastro de produto. O estado fica em hooks próprios, sem biblioteca de estado, e os componentes são escritos no projeto, porque o enunciado pede componentes reutilizáveis. Os formulários usam React Hook Form com Zod, e os avisos, `sonner`.

## Uso

Na edição do pedido, a quantidade e o preço são salvos ao sair do campo ou com Enter. Subtotal, total e estoque sempre vêm da API. O campo de quantidade só aceita números dentro do disponível, e a API valida de novo.

## Busca

A lista de clientes e a de produtos são buscadas na API enquanto a pessoa digita, uma página por vez. O filtro da lista de pedidos fica no endereço da página.

## Acessibilidade

A meta é WCAG 2.2 nível AA: tudo funciona pelo teclado, há um atalho para pular ao conteúdo e o total do pedido é anunciado quando muda. As telas são conferidas com axe nos testes de ponta a ponta.

## Testes

Os testes de componente conferem o que a pessoa vê e o que é enviado à API, com o `fetch` substituído. Os de ponta a ponta usam o front, a API e o banco de verdade. Todo defeito corrigido ganhou um cenário em `e2e/testes/interface/regressoes.spec.ts`.

## Visual

O sistema segue a identidade de `conhecimento.fgv.br`: azul-marinho `#002D4D` no cabeçalho e nas ações principais, turquesa `#01BFBF` apenas como filete (não tem contraste para texto) e a fonte Google Sans Flex.

As telas seguem o mesmo padrão: título no topo e conteúdo em cartões com borda fina. O menu marca a página atual. Os cadastros têm ilustrações do [unDraw](https://undraw.co/license), de uso livre, recoloridas para a marca.
