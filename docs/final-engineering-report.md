# Final Engineering Report

## Implemented features
- Monorepo with Next.js and NestJS applications.
- PostgreSQL/Prisma schema with normalized employee, department, country, salary, role/user, and audit entities.
- JWT HttpOnly-cookie authentication and backend role guards.
- Server-side employee search, filtering, sorting, and pagination.
- Effective-dated salary revisions with positive amount/currency/frequency validation and transaction/audit support.
- Currency-aware dashboard and analytics APIs.
- CSV employee/salary exports with spreadsheet formula protection.
- CSV employee preview with validation, duplicate detection, row errors, and valid-row controlled import.
- Audit log APIs and sensitive-operation records.
- Docker Compose services and environment examples.
- Responsive Next.js HR dashboard, login, employee, salary, analytics, report, and audit views.

## Architecture decisions
The frontend and API are separate deployable applications. NestJS owns authorization and business rules. Prisma is the database boundary. Audit records are append-oriented and application mutation APIs do not exist. Salary figures are grouped by currency and are not mixed using undocumented exchange rates.

## Database design
The normalized schema and migration are in `prisma/schema.prisma` and `prisma/migrations/`. Key indexes cover employee search and salary effective dates. Monetary values use `Decimal(14,2)`.

## API documentation
Swagger is served at `/docs`. Main API prefixes include `/api/auth`, `/api/employees`, `/api/salaries`, `/api/analytics`, `/api/audit-logs`, `/api/reports`, `/api/imports`, and `/api/exports`.

## Test and build results
- Monorepo build: passed.
- Backend unit tests: 3 passed across health and salary validation suites.
- Backend lint: passed with no errors.
- Frontend production build: passed.

## Seed verification
The deterministic seed is implemented to recreate exactly 10,000 development employees and validate the count after seeding. Docker daemon/database execution could not be performed in the current environment because Docker Desktop was unavailable, so live database count verification remains an environment-dependent final run.

## Performance considerations
Employee and salary listings use database pagination and explicit relation selects. Search uses indexed columns and Prisma relational filtering. Dashboard metrics use count/groupBy/raw aggregates rather than browser-side record processing.

## Known limitations
- CSV import previews and imports valid rows but does not yet use asynchronous bulk jobs.
- CSV export is deliberately limited to 100 rows in the initial implementation and should be changed to streaming for large unrestricted exports.
- Multi-currency exchange-rate conversion is intentionally absent.
- Frontend role UI is presentation-only; all authorization is enforced by the API.

## Deployment
Use Docker Compose for local development and managed PostgreSQL for production. Apply migrations with `pnpm prisma:deploy`, configure HTTPS/CORS/JWT secrets, and disable development seed use.

## Suggested future improvements
Add approval workflows, streaming/background CSV imports, fine-grained field-level permissions, Redis caching, query-plan review, audit immutability enforcement, MFA, and integration tests with disposable PostgreSQL containers.
