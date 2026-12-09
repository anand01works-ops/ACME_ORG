# Trade-offs

- **Separation of applications:** independent Next.js and NestJS deployment boundaries add complexity but provide clear API contracts and scalable ownership.
- **Currency data:** salaries are not converted in the MVP. Aggregates are grouped by `(currency, payFrequency)` or clearly labeled for the raw salary amount.
- **Salary history:** a revision closes the prior open record and creates a new record instead of overwriting data. This supports correctness and auditability at the cost of more rows.
- **Indexes:** targeted indexes support employee search and effective-date lookup. Composite indexes may be added after query-plan evidence.
- **Audit values:** audit records store selected changed fields rather than complete sensitive objects.
- **CSV import:** preview and controlled batch import prioritize validation and no silent row loss over one-request high-throughput behavior.
- **Seed scale:** exactly 10,000 synthetic employees is large enough for pagination and aggregation verification without retaining personal data.
