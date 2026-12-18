# syntax=docker/dockerfile:1

# ---- Etapa 1: dependencias de producción ----
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

# ---- Etapa 2: imagen final mínima ----
FROM node:24-alpine AS runtime
ARG APP_VERSION=dev
ENV NODE_ENV=production \
    PORT=3000 \
    APP_VERSION=${APP_VERSION}
LABEL org.opencontainers.image.title="agiles-tasks-api" \
      org.opencontainers.image.description="API de tareas - práctica CI/CD CESA7000" \
      org.opencontainers.image.version="${APP_VERSION}"

# Actualiza paquetes del sistema base para reducir CVEs que reporta Trivy y elimina
# npm/corepack: la app no los usa en ejecución y su dependencia "tar" traía CVEs HIGH.
RUN apk upgrade --no-cache \
 && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
           /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack

WORKDIR /app
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node package.json ./
COPY --chown=node:node src ./src

# No ejecutar como root
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/health || exit 1

CMD ["node", "src/server.js"]
