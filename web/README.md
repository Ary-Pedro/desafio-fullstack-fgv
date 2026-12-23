# Web

Interface do sistema de vendas em Next.js (App Router), com TypeScript e Tailwind CSS.

## Finalidade

Telas para o vendedor e o estoquista: pedidos, cadastros de clientes e produtos, e o pedido com seus itens e total.

## Escopo

**Hoje**

- Next.js 16 com TypeScript, Tailwind, ESLint, React Hook Form, Zod e sonner.
- Cinco rotas com telas provisórias (só o título): pedidos, editar pedido, detalhe do pedido, novo produto e novo cliente.
- Componentes base em `src/components/ui` (botão, campos, modal, confirmação, estado e avisos), hooks e camada de rede em `src/lib/api.ts`, máscaras e schemas em `src/lib`.
- As telas ainda não chamam a API.

**Planejado** (ver [TODO.md](TODO.md))

- Telas reais das cinco rotas, chamando a API pela camada de rede.
- Entrada de estoque e impressão do detalhe do pedido.

**Fora do escopo**

- Login.
- Dados de exemplo no sistema.

## Como rodar

Pré-requisito: Node.js com npm. O projeto foi criado com Node.js 24.

1. Na raiz do repositório, rode `npm --prefix web install`.
2. Copie `web/.env.example` para `web/.env.local`. A variável `NEXT_PUBLIC_API_URL` aponta para a API; sem ela, o padrão é `http://localhost:5080`.
3. Rode `npm --prefix web run dev`.
4. Abra `http://localhost:3000`.

Outros comandos:

- `npm --prefix web run lint`: ESLint.
- `npm --prefix web run build`: build de produção.
- `npm --prefix web run start`: sobe o build de produção (depois de `build`).

A API precisa estar rodando para as telas funcionarem. Ver [../api/README.md](../api/README.md).

## Planejamento e entregas

- O que falta: [TODO.md](TODO.md).
- Escolhas técnicas, visual e estrutura de pastas: [ARQUITETURA.md](ARQUITETURA.md).
