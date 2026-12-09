FROM node:22-alpine
RUN corepack enable
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY prisma ./prisma
COPY apps/api ./apps/api
RUN pnpm install --frozen-lockfile --ignore-scripts
RUN pnpm --filter api prisma:generate
RUN pnpm --filter api build
EXPOSE 3001
CMD ["pnpm", "--filter", "api", "start:prod"]
