UPDATE "Employee"
SET "lastName" = CASE (substring("employeeId" FROM 6 FOR 5)::integer % 10)
  WHEN 0 THEN 'Anderson'
  WHEN 1 THEN 'Baker'
  WHEN 2 THEN 'Chen'
  WHEN 3 THEN 'Davis'
  WHEN 4 THEN 'Evans'
  WHEN 5 THEN 'Foster'
  WHEN 6 THEN 'Garcia'
  WHEN 7 THEN 'Harris'
  WHEN 8 THEN 'Ivanov'
  WHEN 9 THEN 'Jones'
END
WHERE "employeeId" ~ '^ACME-[0-9]{5}$'
  AND substring("employeeId" FROM 6 FOR 5)::integer BETWEEN 1 AND 10000
  AND "lastName" = 'Sample' || ((substring("employeeId" FROM 6 FOR 5)::integer % 100)::text);
