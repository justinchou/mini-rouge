FROM node:22-alpine AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN timeout -k 5 90 npm ci --no-audit --no-fund --fetch-retries=1 --registry=https://registry.npmmirror.com || \
    npm ci --no-audit --no-fund --replace-registry-host=always --registry=https://registry.npmjs.org

FROM dependencies AS build
COPY tsconfig.json vite.config.ts index.html ./
COPY admin/index.html ./admin/
COPY src ./src
COPY public ./public
COPY server ./server
COPY shared ./shared
COPY tests ./tests
RUN npm run build && find dist -type f \( -name '*.js' -o -name '*.css' -o -name '*.glb' \) \
    -exec sh -c 'gzip -9c "$1" > "$1.gz"' sh {} \;

FROM node:22-alpine AS api
WORKDIR /app
COPY --from=dependencies /app/node_modules ./node_modules
COPY package.json LICENSE ./
COPY server ./server
COPY shared ./shared
COPY public/THIRD-PARTY-NOTICES.txt ./public/
USER node
CMD ["node", "--import", "tsx", "server/index.ts"]

FROM nginx:alpine AS web
COPY deploy/nginx.conf /etc/nginx/nginx.conf
COPY --from=build /app/dist/ /srv/game/
COPY LICENSE /srv/game/
