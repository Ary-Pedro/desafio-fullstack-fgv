# Arquitetura do front

## Escolhas

- **Next.js com App Router.** O enunciado exige Next.js e App Router, com uma rota única por tela.
- **TypeScript.** Os tipos seguem os formatos da API.
- **Tailwind CSS.** Desejável no enunciado.
- **Hooks próprios, sem biblioteca de estado.** O enunciado pede hooks para o estado da tela.
- **Camada de rede única e máscaras.** Desejáveis no enunciado.
- **React Hook Form e Zod** para formulários e validação (planejados).
- **`sonner` para avisos.** Os demais componentes são escritos à mão, porque o enunciado pede componentes reutilizáveis.
- **Identidade visual da FGV Conhecimento.** O sistema se apresenta como sistema interno e avisa que é projeto de candidatura. O contraste limita o uso do turquesa.
- **Modelo oficial `create-next-app`.**
- **Licença MIT ou Apache 2.0** para qualquer pacote adotado.

## Descartados

- **Shadcn/ui e outros componentes prontos.** O enunciado pede componentes reutilizáveis criados pelo projeto.
- **TanStack Query e SWR.** O enunciado avalia os hooks.
- **`react-imask` e `openapi-typescript`.** São só duas máscaras e sete tipos.
- **Painéis prontos e boilerplates.** Trazem peso que o teste não pede.

## Visual

Planejado. Base: identidade de `https://conhecimento.fgv.br/`, com padrão de listas e formulários do Shopify Polaris.

## Estrutura de pastas

```
web/
├── src/
│   ├── app/                rotas do App Router
│   │   ├── layout.tsx      layout raiz (idioma pt-BR, metadados)
│   │   ├── page.tsx        página inicial (provisória)
│   │   └── globals.css
│   ├── components/         componentes reutilizáveis
│   ├── hooks/              hooks de estado
│   └── lib/                utilitários e camada de rede (planejado)
├── eslint.config.mjs
├── next.config.ts
├── package.json
└── tsconfig.json
```

As cinco rotas (`/`, `/pedidos/[id]/editar`, `/pedidos/[id]`, `/produtos/novo` e `/clientes/novo`) ainda serão criadas.
