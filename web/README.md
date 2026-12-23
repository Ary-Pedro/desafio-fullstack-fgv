# Front

Como rodar as telas. Os comandos são executados na pasta raiz do projeto; o passo a passo completo está no [README principal](../README.md). O desenho delas está em [ARQUITETURA.md](ARQUITETURA.md).

É preciso o Node.js 24 e a [API](../api/README.md) no ar.

```
npm --prefix web install
npm --prefix web run dev
```

Abra `http://localhost:3000`. Por padrão o front chama a API em `http://localhost:5080`; para mudar, copie `web/.env.example` para `web/.env.local` e ajuste `NEXT_PUBLIC_API_URL`.

Para a versão de produção, use `npm --prefix web run build` e depois `npm --prefix web run start`.

## Publicar

Na hospedagem do front, a pasta do projeto é `web` e a variável `NEXT_PUBLIC_API_URL` leva o endereço HTTPS da API. Ela é lida no build, então mudar o valor pede um novo deploy. Na Vercel, o site sai marcado para não aparecer em buscadores.

## Testes

`web/tests` tem os testes de unidade e de componente (Vitest), que não precisam da API.

```
npm --prefix web test
```

`web/e2e` tem os testes de ponta a ponta (Playwright):

| Pasta | O que guarda |
|---|---|
| `testes` | Os cenários, separados por área: `pedidos`, `cadastros`, `interface` e `api` |
| `fixtures` | Dados fixos usados pelos testes |
| `support` | Preparação dos dados pela API, passos repetidos das telas e a recriação do banco |

Cada teste cria os dados de que precisa, no banco `VendasE2E`, e não depende de outro. Como rodar está no [README principal](../README.md).
