# Web

Interface do sistema de vendas em Next.js (App Router), com TypeScript e Tailwind CSS.

## Finalidade

Telas para o vendedor e o estoquista: pedidos, cadastros de clientes e produtos, e o pedido com seus itens e total.

## Escopo

**Hoje**

- Projeto Next.js 16 criado, com TypeScript, Tailwind e ESLint.
- Página inicial com o título "Sistema de Vendas". Não chama a API.

**Planejado** (ver [TODO.md](TODO.md))

- Cinco telas: pedidos, pedido, detalhe do pedido, cadastro de produtos e cadastro de clientes.
- Chamadas à API em `http://localhost:5080`, por uma camada de rede única.
- Máscaras de CNPJ, moeda e data.

**Fora do escopo**

- Login.
- Dados de exemplo no sistema.

## Como rodar

Pré-requisito: Node.js com npm. O projeto foi criado com Node.js 24.

1. Na raiz do repositório, rode `npm --prefix web install`.
2. Rode `npm --prefix web run dev`.
3. Abra `http://localhost:3000`.

Outros comandos:

- `npm --prefix web run lint`: ESLint.
- `npm --prefix web run build`: build de produção.
- `npm --prefix web run start`: sobe o build de produção (depois de `build`).

A API precisa estar rodando para as telas funcionarem. Ver [../api/README.md](../api/README.md).

## Planejamento e entregas

- O que falta: [TODO.md](TODO.md).
- Escolhas técnicas, visual e estrutura de pastas: [ARQUITETURA.md](ARQUITETURA.md).
