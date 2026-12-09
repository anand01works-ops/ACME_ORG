FROM node:22-alpine
RUN corepack enable
WORKDIR /app
COPY pnpm-workspace.yaml package.json* ./
COPY apps/api/package.json apps/api/package.json
COPY prisma ./prisma
COPY apps/api ./apps/api
RUN pnpm install --ignore-scripts
RUN pnpm --filter api prisma:generate
RUN pnpm --filter api build
EXPOSE 3001
CMD ["pnpm", "--filter", "api", "start:prod"]
