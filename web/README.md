# Front

Como rodar as telas. Os comandos são executados na pasta raiz do projeto; o passo a passo completo está no [README principal](../README.md). O desenho delas está em [ARQUITETURA.md](ARQUITETURA.md).

É preciso o Node.js 24 e a [API](../api/README.md) no ar.

```
npm --prefix web install
npm --prefix web run dev
```

Abra `http://localhost:3000`. Por padrão o front chama a API em `http://localhost:5080`; para mudar, copie `web/.env.example` para `web/.env.local` e ajuste `NEXT_PUBLIC_API_URL`.

Para a versão de produção, use `npm --prefix web run build` e depois `npm --prefix web run start`.
