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

The database layer uses Prisma. Salary revisions lock the employee and run with their audit entries in a transaction. Employee imports use a read-only validation preview followed by a transactional bulk insert; all rows must validate before confirmation. Server-side employee and salary services use explicit selects and pagination.

JSON inputs are validated with Nest's global validation pipe. API errors use Nest's standard error responses; report endpoints return CSV downloads. CSV output neutralizes spreadsheet formulas.
