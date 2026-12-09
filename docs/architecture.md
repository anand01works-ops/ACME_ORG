# Architecture

ACME uses a pnpm monorepo with separate Next.js and NestJS applications.

```text
apps/
  web/        Next.js App Router frontend
  api/        NestJS REST backend
packages/
  contracts/  Shared API/type definitions (optional)
prisma/       Prisma schema and deterministic seed
docs/         Engineering documentation
```

The API is the security boundary: JWT authentication is enforced with HttpOnly cookies, and role guards are applied to every sensitive endpoint. The frontend protects routes for UX, but never relies on frontend checks for authorization.

The database layer uses Prisma. Salary updates and salary revision creation run in transactions. Audit entries are inserted in the same unit of work where practical. Server-side employee and salary services use explicit selects and pagination.

API responses use a consistent JSON shape. Validation is centralized with Nest global pipes, and all exceptions pass through a centralized exception filter.
