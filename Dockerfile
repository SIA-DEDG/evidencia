# syntax=docker/dockerfile:1

# Imagem do EvidêncIA para a VPS. O `vite preview` serve o build de `dist/` e a
# rota /api/dashboard (server/dashboardApiPlugin.ts), como o `npm start`.

FROM node:24-alpine AS build
WORKDIR /app

COPY package.json package-lock.json .npmrc ./
# O NPM_TOKEN (pacote privado @sia-dedg/shared-ui) entra como segredo de build:
# fica disponível só durante o `npm ci` e não é gravado em nenhuma camada.
RUN --mount=type=secret,id=npm_token,env=NPM_TOKEN \
    npm ci

COPY . .
RUN npm run build


FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY --from=build /app/package.json /app/vite.config.ts ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/server ./server
COPY --from=build /app/dist ./dist

# Ao iniciar, o Vite compila o vite.config.ts em node_modules/.vite-temp.
RUN mkdir -p node_modules/.vite-temp && chown node:node node_modules/.vite-temp

USER node
EXPOSE 4173
CMD ["node_modules/.bin/vite", "preview", "--host", "0.0.0.0", "--port", "4173", "--strictPort"]
