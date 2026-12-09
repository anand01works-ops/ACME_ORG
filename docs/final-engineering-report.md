# Final Engineering Report

## Implemented features

- Monorepo with Next.js and NestJS applications.
- PostgreSQL/Prisma schema with normalized employee, department, country, salary, role/user, and audit entities.
- JWT HttpOnly-cookie authentication and backend role guards.
- Server-side employee search, filtering, sorting, and pagination.
- Effective-dated salary revisions with positive decimal/currency/frequency validation, employee-row locking, overlap checks, transaction, and audit support.
- Currency- and pay-frequency-separated dashboard and analytics aggregates.
- Filterable salary management and analytics by country, department, currency, and pay frequency.
- CSV employee import with a read-only preview, duplicate/reference validation, per-row errors, and all-or-nothing transactional confirmation.
- Complete filtered employee and salary exports with spreadsheet formula protection and export audit records.
- Audit log APIs and sensitive-operation records.
- Docker Compose services and environment examples.
- Responsive Next.js HR dashboard, login, employee, salary, analytics, report/import, and audit views.
- Portal forms for creating/editing employees and recording salary revisions with backend authorization.

## Architecture decisions

The frontend and API are separate deployable applications. NestJS owns authorization and business rules. Prisma is the database boundary. Audit entries are written in the same unit of work as mutations where practical. Salary figures are grouped by currency and pay frequency and are not mixed using undocumented exchange rates.

## Database design

The normalized schema and migrations are in `prisma/schema.prisma` and `prisma/migrations/`. Key indexes cover employee search and salary effective dates. Monetary values use `Decimal(14,2)`. The salary-integrity migration adds a valid effective-date check, an index enforcing at most one open salary record per employee, and a supporting lookup index. A separate data migration replaces the old generated `Sample##` last names for matching seeded ACME employee IDs. Neither migration was applied as part of this implementation; review and back up the target database before applying.

## API documentation

Swagger is served at `/docs`. Main API prefixes include `/api/auth`, `/api/employees`, `/api/salaries`, `/api/analytics`, `/api/audit-logs`, `/api/reports`, `/api/imports`, and `/api/exports`.

## Test and build results

Verified in the current workspace: API build and lint passed; 9 API unit tests passed; the API health e2e test passed; frontend build and lint passed; Prisma schema validation and Docker Compose configuration validation passed. The Docker image build could not be exercised because the Docker daemon was unavailable. Passing local checks are not evidence of a deployed application or an applied production migration.

## Seed verification

The deterministic seed is implemented to recreate exactly 10,000 development employees and validate the count after seeding. The seed is destructive and must not be run against production. A live database count should be rechecked in the chosen staging environment before submission.

## Performance considerations

Employee and salary listings use database pagination and explicit relation selects. Search uses relational database filters; analytics use database counts, grouping, and aggregate queries rather than browser-side record processing. CSV preview validates rows in batches instead of issuing a database lookup per row, and confirmation uses a bulk insert in a transaction. CSV export currently loads the complete filtered result into memory and is not streamed; very large historical exports may need streaming.

## Known limitations

- Multi-currency exchange-rate conversion is intentionally absent; analytics keep values separated by currency and pay frequency.
- The new salary-integrity and seeded-name migrations are not automatically applied and must be applied to the intended database after review.
- CSV imports are synchronous and limited to 10,000 rows and 10 MB.
- CSV exports are complete but not streamed.
- Frontend role UI is presentation-only; all authorization is enforced by the API.
- The repository does not include disposable-PostgreSQL integration tests, a deployed application URL, or a demonstration video.

## Deployment

Use Docker Compose for local development and managed PostgreSQL for production. Apply migrations with `pnpm prisma:deploy`, configure HTTPS/CORS/JWT secrets, and never run the development seed against production. The application still needs deployment-specific smoke tests and a recorded demonstration before assessment submission.

## Suggested future improvements

Add approval workflows, streaming/background CSV processing, fine-grained field-level permissions, query-plan review, audit immutability enforcement, and MFA if the assessment scope expands.
