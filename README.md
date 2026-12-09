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
$env:DATABASE_URL = "postgresql://acme:acme@localhost:5432/acme"
$env:JWT_SECRET = "local-development-secret-change-me"
$env:PORT = "3001"
$env:WEB_ORIGIN = "http://localhost:3000"
pnpm install
pnpm prisma:generate
pnpm prisma:migrate
pnpm seed
pnpm dev
```

Frontend: `http://localhost:3000`  
API: `http://localhost:3001`  
Swagger: `http://localhost:3001/docs`

Keep the PowerShell window open while you use the app; `pnpm dev` runs both the API and frontend. If PostgreSQL is already installed locally instead of using Docker, start it first and set `DATABASE_URL` to that database. The `$env:` values only apply to the current PowerShell window.

## Managing records in the portal

Sign in as `SUPER_ADMIN` or `HR_MANAGER` to use **Employees → Add employee/Edit** and **Salary Management → Revise salary**. Those forms call the authenticated API and write to PostgreSQL; changes are reflected in the listing and audit log. `HR_VIEWER` can view records but cannot make changes. Seeded employees are synthetic demo records—you can edit them or add your own.

Employee and salary lists support server-side search, filtering, sorting, and pagination. Salary amount filters and sorting require a currency and pay frequency so incomparable pay units are not mixed. Analytics group compensation by currency and frequency and do not apply exchange-rate conversion.

The **Reports & Data Import** page exports complete filtered CSV datasets. Employee CSV imports first run a read-only preview; every row must pass validation before **Confirm import** creates records in a single transaction. The CSV template lists the required headers. Imports are limited to 10,000 rows and 10 MB per file.

Full Docker setup:

```powershell
docker compose up --build -d
docker compose --profile seed run --rm seed
```

Compose applies migrations before starting the API. The optional `seed` profile is destructive and should only be used with the local development database.

## Database commands

```powershell
pnpm prisma:generate
pnpm prisma:migrate
pnpm prisma:deploy
pnpm seed
```

The seed deletes and recreates development employee data, creates exactly 10,000 synthetic employees, and verifies the count. It is not safe for production. A deterministic rerun recreates the demo dataset without duplicate IDs or emails.
The salary-integrity migration adds a database check for valid effective date ranges, a unique partial index permitting only one open salary record per employee, and a supporting lookup index. Apply it only to the intended database after backing up production data; do not run the destructive seed against production.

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