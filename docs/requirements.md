# ACME Employee Salary Management — Product Requirements

## Product objective
Replace spreadsheet-based employee and compensation management with a secure, auditable HR application for approximately 10,000 employees across multiple countries.

## Target persona
**HR Manager:** needs accurate employee records, salary history, reporting, and analytics while protecting sensitive compensation data.

## Business problem
Salary spreadsheets are difficult to filter consistently, can be overwritten, lack reliable approval and audit trails, mix currencies incorrectly, and do not scale for an enterprise employee population.

## Core features
- JWT/HttpOnly-cookie authentication with role-based access.
- Employee CRUD, search, filtering, sorting, and server-side pagination.
- Immutable effective-dated salary history with overlap prevention.
- Currency-aware dashboard and salary analytics.
- CSV employee/salary import and export.
- Auditable employee, salary, import, and export operations.

## MVP scope
The MVP includes HR-only web workflows, three roles (`SUPER_ADMIN`, `HR_MANAGER`, `HR_VIEWER`), a PostgreSQL-backed employee model, salary revisions, operational analytics, filtered CSV exports, controlled CSV imports, Docker Compose development, and seed data representing exactly 10,000 employees. Dashboard salary figures remain grouped by currency; no exchange-rate conversion is assumed.

## Explicit exclusions
- Payroll execution, tax calculation, payslips, payment files, and bank integrations.
- Performance reviews, leave management, benefits, recruiting, and employee self-service.
- Approval workflows and configurable salary bands.
- Multi-currency exchange conversion or accounting consolidation.
- Automatic notifications and external identity providers.

These items are excluded because they require separate regulatory, accounting, workflow, and integration design that would obscure the assessment's employee, salary-history, analytics, and audit objectives.

## Technical assumptions
- PostgreSQL is the source of truth and monetary values use `Decimal` types.
- The NestJS API owns authorization and salary business rules.
- One user session maps to one role for the MVP.
- Employee and salary data are organization-internal.
- Annual and monthly salaries are not summed into a universal total; currency-specific reporting documents any pay-frequency interpretation.
- The seed is synthetic and deterministic.

## Success criteria
- 10,000 synthetic employees can be seeded and queried through indexed server-side pagination.
- Authorized HR users can create, update, deactivate, and revise employees/salaries.
- Salary periods do not overlap and every sensitive change has an audit record.
- Analytics and dashboards execute through backend/database aggregation and clearly separate currencies.
- CSV workflows validate rows and prevent formula injection.
- Automated tests cover authentication, CRUD, salary rules, role restrictions, and CSV behavior.
