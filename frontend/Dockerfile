FROM node:26-slim AS build
WORKDIR /srv
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Оба адреса попадают в сборку, поэтому после их смены образ нужно пересобрать.
ARG BACKEND_URL=http://backend:8100
ARG SITE_URL=http://localhost:3100
ENV BACKEND_URL=$BACKEND_URL SITE_URL=$SITE_URL
RUN npm run build && npm prune --omit=dev --no-audit --no-fund

FROM node:26-slim
WORKDIR /srv
ARG BACKEND_URL=http://backend:8100
ARG SITE_URL=http://localhost:3100
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 BACKEND_URL=$BACKEND_URL SITE_URL=$SITE_URL
COPY --from=build --chown=node:node /srv ./
USER node
EXPOSE 3100
CMD ["node", "node_modules/next/dist/bin/next", "start", "-p", "3100"]
