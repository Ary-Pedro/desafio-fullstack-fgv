# Imagem do front. O contexto de build é a pasta web.
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# O Next grava este endereço nos arquivos do navegador durante o build, então mudar o valor pede um build novo.
ARG NEXT_PUBLIC_API_URL=http://localhost:5080
RUN BUILD_DOCKER=1 npm run build

# A imagem final leva só o que o site precisa para rodar, sem o código-fonte nem as ferramentas de build.
FROM node:24-alpine
WORKDIR /app
# Com 0.0.0.0, o site aceita conexões de fora do contêiner.
ENV NODE_ENV=production HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
