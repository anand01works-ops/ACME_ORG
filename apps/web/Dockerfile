FROM node:22-alpine
RUN corepack enable
WORKDIR /app
COPY pnpm-workspace.yaml package.json* ./
COPY apps/web/package.json apps/web/package.json
COPY apps/web ./apps/web
RUN pnpm install --ignore-scripts
RUN pnpm --filter web build
EXPOSE 3000
CMD ["pnpm", "--filter", "web", "start"]
