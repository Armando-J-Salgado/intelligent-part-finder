# Build with this folder as the context: docker build -t frontend frontend
FROM node:24-alpine AS base
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && corepack install

FROM base AS build
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM node:24-alpine
# The standalone server listens on HOSTNAME, which Docker otherwise sets to the container id.
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
WORKDIR /app
# The standalone output already carries the production dependencies it uses.
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static .next/static
USER node
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --start-interval=1s \
  CMD node -e "fetch('http://127.0.0.1:' + process.env.PORT + '/health').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
CMD ["node", "server.js"]
