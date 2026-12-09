# ACME Employee Salary Management

Production-oriented monorepo for employee and salary management.

## Demo account

- Email: `admin@acme.local`
- Password: `Admin@123`

This seeded account is for local development only.

## Stack

- Frontend: Next.js App Router, TypeScript, Tailwind CSS, Recharts
- Backend: NestJS, REST, Swagger
- Database: PostgreSQL, Prisma
- Auth: JWT in HttpOnly cookie, role-based authorization
- Tooling: pnpm, Docker Compose, Vitest

## Local setup

```powershell
docker compose up -d postgres
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/web/.env.example apps/web/.env.local
pnpm install
pnpm prisma:generate
pnpm prisma:migrate
pnpm seed
pnpm dev
```

Frontend: `http://localhost:3000`  
API: `http://localhost:3001`  
Swagger: `http://localhost:3001/docs`

Full Docker setup:

```powershell
docker compose up --build
```

## Database commands

```powershell
pnpm prisma:generate
pnpm prisma:migrate
pnpm prisma:deploy
pnpm seed
```

The seed deletes and recreates development employee data, creates exactly 10,000 synthetic employees, and verifies the count. It is not safe for production. A deterministic rerun recreates the demo dataset without duplicate IDs or emails.

## Verification

```powershell
pnpm build
pnpm test
pnpm lint
```

## Documentation

- [Requirements](./docs/requirements.md)
- [Architecture](./docs/architecture.md)
- [Database design](./docs/database-design.md)
- [Implementation plan](./docs/implementation-plan.md)
- [Trade-offs](./docs/trade-offs.md)

## Deployment

Set a long, random `JWT_SECRET` and production database values. Deploy the frontend to Vercel/AWS and the API to ECS/EC2 with HTTPS. Set `WEB_ORIGIN` to the frontend origin and `NEXT_PUBLIC_API_URL` to the public API URL. Run `pnpm prisma:deploy` before starting the API. Use a managed PostgreSQL service with backups and TLS. Secure cookies require HTTPS in production.