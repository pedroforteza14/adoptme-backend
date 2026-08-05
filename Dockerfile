# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Etapa 1: deps
# Instala solo las dependencias de producción en una capa separada.
# Al copiar únicamente package*.json antes del npm ci, esta capa se cachea
# y solo se reconstruye si cambian las dependencias, no ante cada cambio de código.
# ---------------------------------------------------------------------------
FROM node:22-alpine AS deps

WORKDIR /app

COPY package.json package-lock.json ./

# npm ci respeta el lockfile de forma exacta y es reproducible.
# --omit=dev deja fuera mocha, chai, supertest y mongodb-memory-server,
# que pesan cientos de MB y no hacen falta en runtime.
RUN npm ci --omit=dev && npm cache clean --force

# ---------------------------------------------------------------------------
# Etapa 2: runtime
# Imagen final mínima: solo el runtime de Node, node_modules de producción
# y el código fuente. Nada de toolchain de build ni dependencias de desarrollo.
# ---------------------------------------------------------------------------
FROM node:22-alpine AS runtime

ENV NODE_ENV=production \
    PORT=8080

WORKDIR /app

# tini como init: reapea procesos zombie y reenvía las señales al proceso Node,
# necesario para que docker stop cierre la app de forma ordenada.
#
# Además se elimina el CLI de npm que trae la imagen base. La app se ejecuta con
# "node src/server.js" y nunca necesita npm en runtime, pero sus dependencias
# embebidas (tar, sigstore, picomatch, brace-expansion, ip-address) aportaban
# 1 CVE crítica y 7 altas al escaneo. Sacarlo deja la imagen en 0 vulnerabilidades
# conocidas. No reduce el tamaño (los archivos vienen de una capa base y el rm
# solo escribe un whiteout encima), pero sí elimina la superficie de ataque.
RUN apk add --no-cache tini \
    && rm -rf /usr/local/lib/node_modules/npm \
              /usr/local/bin/npm \
              /usr/local/bin/npx

COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src

# La imagen oficial de Node ya trae el usuario sin privilegios "node" (uid 1000).
# Correr como no-root limita el daño ante una vulnerabilidad en la app.
USER node

EXPOSE 8080

# Verifica el endpoint /health con el fetch nativo de Node: no hace falta
# instalar curl ni wget solo para el healthcheck.
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8080)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "src/server.js"]
