ALTER TABLE "SalaryRecord"
ADD CONSTRAINT "SalaryRecord_effectiveEnd_after_start_check"
CHECK ("effectiveEnd" IS NULL OR "effectiveEnd" >= "effectiveStart");

CREATE UNIQUE INDEX "SalaryRecord_one_open_per_employee_idx"
ON "SalaryRecord"("employeeId")
WHERE "effectiveEnd" IS NULL;

CREATE INDEX "SalaryRecord_employeeId_effectiveEnd_effectiveStart_idx"
ON "SalaryRecord"("employeeId", "effectiveEnd", "effectiveStart");
