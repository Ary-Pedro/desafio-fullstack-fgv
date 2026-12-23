# Arquitetura do front

## Escolhas

- **Next.js com App Router.** O enunciado exige Next.js e App Router, com uma rota única por tela.
- **TypeScript.** Os tipos seguem os formatos da API.
- **Tailwind CSS.** Desejável no enunciado.
- **Hooks próprios, sem biblioteca de estado.** O enunciado pede hooks para o estado da tela.
- **Camada de rede única e máscaras.** Desejáveis no enunciado.
- **React Hook Form e Zod** (com `@hookform/resolvers`) para formulários e validação. Os formulários entram com as telas.
- **`sonner` para avisos.** Os demais componentes são escritos à mão, porque o enunciado pede componentes reutilizáveis.
- **Prettier** para formatação, como dependência de desenvolvimento. Sem arquivo de configuração próprio: usa o padrão.
- **Identidade visual da FGV Conhecimento.** O sistema se apresenta como sistema interno e avisa que é projeto de candidatura. O contraste limita o uso do turquesa.
- **Modelo oficial `create-next-app`.**
- **Licença MIT ou Apache 2.0** para qualquer pacote adotado.

## Descartados

- **Shadcn/ui e outros componentes prontos.** O enunciado pede componentes reutilizáveis criados pelo projeto.
- **TanStack Query e SWR.** O enunciado avalia os hooks.
- **`react-imask` e `openapi-typescript`.** São só duas máscaras e sete tipos.
- **Painéis prontos e boilerplates.** Trazem peso que o teste não pede.

## Visual

Base: identidade de `https://conhecimento.fgv.br/`, com o padrão de listas e formulários do Shopify Polaris (referência, sem código copiado).

**Uso.** Vendedor registrando pedidos: lista com filtros, pedido com itens e total, cadastros de clientes e produtos. O sistema se apresenta como interno e avisa que é projeto de candidatura.

**Cores** (`src/app/globals.css`, bloco `@theme`)

- Primária `#002D4D` (cabeçalho e botão primário); hover `#0B3F69`.
- Link e foco `#0C63AA`. Perigo `#B91C1C`.
- Turquesa `#01BFBF` só como filete sobre o marinho (separador do título). Nunca em texto ou botão claro: contraste 2,3:1 sobre branco.
- Texto `#212529`; texto secundário `#495057`.
- Borda `#CED4DA`; fundo `#F8F9FA`; cartão `#FFFFFF`.

**Tipografia**

- Google Sans Flex, por `next/font/google`, na variável `--font-fonte`; a fonte de reserva é a do sistema.
- Aviso no build: `Failed to find font override values for font Google Sans Flex. Skipping generating a fallback font.` O Next não gera fonte de reserva com métricas próprias, então a troca de fonte pode deslocar o texto ao carregar. Aceito por enquanto.
- Títulos: `text-2xl font-semibold` na página; `text-lg font-semibold` no modal. Texto de campos, botões e rodapé: `text-sm`.
- Valores numéricos com `tabular-nums` (campos e, nas tabelas, alinhados à direita).

**Espaçamento e forma**

- Cantos `rounded-lg`. Botões, campos e selects com altura `h-10` (40 px).
- Conteúdo da página em `max-w-6xl`, com `px-6 py-8`; cabeçalho com `py-4`.
- Modal `max-w-lg`: cabeçalho com `px-5 py-4`, corpo com `p-5`.

**Estados** (`src/components/ui`)

- `Button`: variantes `primary`, `secondary` e `danger`. Hover por cor; desabilitado com opacidade 50% e cursor bloqueado; `isLoading` mostra um giro e `aria-busy`, e também desabilita; foco visível com contorno de 2 px em `#0C63AA`. Transição só de cor.
- `Input` e `Select`: label sempre visível; erro com borda `perigo`, `aria-invalid` e mensagem ligada por `aria-describedby`.
- `Estado`: carregando (`role="status"`, "Carregando…"), erro (`role="alert"`) e vazio (texto em `emptyMessage`). Com dados, não renderiza nada.
- `Modal`: `<dialog>` nativo. Fecha pelo × ou pelo ESC, e cada um chama `onClose` uma vez. Fechar por `isOpen` não chama `onClose`. Sem transição ainda.
- `ConfirmDialog`: enquanto `isLoading`, o ESC e o × não fecham. O botão de confirmação diz o verbo.
- Avisos de sucesso e erro: `sonner`, via `useToast`.
- Estado vazio do Polaris (dizer o que fazer e trazer o botão): regra do padrão, aplicada nas telas reais.

**Textos**

- Idioma `pt-BR`. Título das páginas termina em "· FGV Conhecimento".
- Cabeçalho: logotipo `/logo-fgv-conhecimento.png` (alt "FGV Conhecimento", 220 px de largura), "Sistema de Vendas" e menu Pedidos, Produtos, Clientes.
- Rodapé: "Projeto de candidatura. Não é um sistema oficial da FGV."
- Botão de confirmação com o verbo ("Remover item"), nunca "OK".
- Ícone da aba: `src/app/favicon.ico`, do site da FGV.

## Estrutura de pastas

```
web/
├── public/
│   └── logo-fgv-conhecimento.png
├── src/
│   ├── app/                       rotas do App Router
│   │   ├── layout.tsx             layout raiz: pt-BR, cabeçalho, rodapé, ToastProvider
│   │   ├── page.tsx               /  (pedidos)
│   │   ├── produtos/novo/page.tsx
│   │   ├── clientes/novo/page.tsx
│   │   ├── pedidos/[id]/page.tsx
│   │   ├── pedidos/[id]/editar/page.tsx
│   │   ├── not-found.tsx, error.tsx   textos em português
│   │   ├── globals.css            Tailwind e cores
│   │   └── favicon.ico
│   ├── components/
│   │   ├── ui/                    componentes reutilizáveis (Button, Input, Select, Modal, ConfirmDialog, Estado, ToastProvider)
│   │   └── telas/                 telas (provisórias)
│   ├── hooks/                     useProdutos, useToast
│   └── lib/                       api.ts (camada de rede), masks.ts, schemas.ts (Zod), types.ts
├── .env.example                   NEXT_PUBLIC_API_URL
├── eslint.config.mjs
├── next.config.ts
├── package.json
└── tsconfig.json
```

As cinco rotas existem, com telas provisórias em `src/components/telas/`.
