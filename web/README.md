# Front

Configuração, publicação e testes do front. Para rodar o projeto, siga o [README principal](../README.md). O motivo de cada escolha está na [arquitetura do front](ARQUITETURA.md).

## Configuração

O front chama a API em `http://localhost:5080`. Para mudar, copie `web/.env.example` para `web/.env.local` e ajuste `NEXT_PUBLIC_API_URL`.

Para ver a versão de produção na própria máquina, use `npm --prefix web run build` e depois `npm --prefix web run start`.

## Publicar

Na hospedagem do front, a pasta do projeto é `web` e a variável `NEXT_PUBLIC_API_URL` leva o endereço HTTPS da API. Ela é lida no build, então mudar o valor pede um novo deploy. Na Vercel, o build para com um erro se ela faltar, e o site sai marcado para não aparecer em buscadores.

Para hospedagens que sobem contêiner há o [Dockerfile](Dockerfile), que usa a porta 3000 e recebe `NEXT_PUBLIC_API_URL` como argumento de build.

## Testes

`web/tests` tem os testes de unidade e de componente (Vitest), que não precisam da API.

```
npm --prefix web test
```

`web/e2e` tem os testes de ponta a ponta (Playwright):

| Pasta | O que guarda |
|---|---|
| `testes` | Os cenários, separados por área: `pedidos`, `cadastros`, `estoque`, `interface` e `api` |
| `fixtures` | Dados fixos usados pelos testes |
| `support` | Preparação dos dados pela API, passos repetidos das telas e a recriação do banco |

Cada teste cria os dados de que precisa, no banco `VendasE2E`, e não depende de outro. Como rodar está no [README principal](../README.md).
