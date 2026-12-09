# Database Design

## ER overview

```text
Role 1---* User
Country 1---* Employee
Department 1---* Employee
Employee 1---* SalaryRecord
Employee *---1 Employee (manager)
User 1---* AuditLog
User 1---* SalaryRecord (creator)
Employee 1---* AuditLog (optional entity reference)
```

Core entities:

- `User`: authentication identity and role.
- `Role`: `SUPER_ADMIN`, `HR_MANAGER`, or `HR_VIEWER`.
- `Employee`: employee identity, employment, department, country, and optional manager.
- `Department`: normalized department data.
- `Country`: normalized country data.
- `SalaryRecord`: effective-dated compensation record with decimal amount, currency, frequency, reason, and creator.
- `AuditLog`: append-only sensitive-operation history with previous/new values and request metadata.

## Important decisions

- Employee and email values are unique.
- Salary amounts use `Decimal(14,2)` and are never represented as JavaScript floats.
- A salary revision locks the employee row, closes the previous open record, inserts the new record, and records the audit event in one transaction.
- Effective periods must not overlap; the service checks overlaps while holding the employee lock. The salary-integrity migration also checks that an end date is not before its start and adds a partial unique index allowing at most one open record per employee.
- Countries and departments are normalized to avoid inconsistent labels.
- Audit logs are append-only at the application level; no user API permits mutation or deletion.
- Salary analytics always group by currency and use explicit pay-frequency semantics.

## Prisma indexes
Indexes are placed on employee ID, email, country ID, department ID, designation, status, and salary employee/effective dates. The new supporting salary index covers employee/current-period lookups. Search and dashboard write/read trade-offs are documented in `trade-offs.md`.
