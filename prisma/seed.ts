import { PrismaClient, Currency, PayFrequency, EmploymentStatus, Gender } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const departments = ['Engineering', 'Human Resources', 'Finance', 'Marketing', 'Sales', 'Operations', 'Customer Support', 'Legal', 'Product'];
const lastNames = ['Anderson', 'Baker', 'Chen', 'Davis', 'Evans', 'Foster', 'Garcia', 'Harris', 'Ivanov', 'Jones'];
const countries = [
  ['US', 'United States', 'New York'], ['IN', 'India', 'Bengaluru'],
  ['GB', 'United Kingdom', 'London'], ['DE', 'Germany', 'Berlin'],
  ['CA', 'Canada', 'Toronto'], ['AU', 'Australia', 'Sydney'], ['SG', 'Singapore', 'Singapore'],
];
const designations = ['Associate', 'Engineer', 'Senior Engineer', 'Lead', 'Manager', 'Director', 'Analyst', 'Specialist'];

function pseudoRandom(index: number, salt = 0) {
  const x = Math.sin((index + 1) * 9301 + salt * 49297) * 233280;
  return x - Math.floor(x);
}

async function main() {
  await prisma.salaryRecord.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.user.deleteMany();

  await prisma.$transaction([
    prisma.country.createMany({ data: countries.map(([code, name]) => ({ code, name })), skipDuplicates: true }),
    prisma.department.createMany({ data: departments.map((name) => ({ name })), skipDuplicates: true }),
  ]);

  const roles = await Promise.all([
    prisma.role.upsert({ where: { name: 'SUPER_ADMIN' }, update: {}, create: { name: 'SUPER_ADMIN' } }),
    prisma.role.upsert({ where: { name: 'HR_MANAGER' }, update: {}, create: { name: 'HR_MANAGER' } }),
    prisma.role.upsert({ where: { name: 'HR_VIEWER' }, update: {}, create: { name: 'HR_VIEWER' } }),
  ]);
  const adminPassword = await bcrypt.hash('Admin@123', 12);
  await prisma.user.upsert({
    where: { email: 'admin@acme.local' },
    update: { passwordHash: adminPassword, roleId: roles[0].id },
    create: { email: 'admin@acme.local', name: 'ACME Administrator', passwordHash: adminPassword, roleId: roles[0].id },
  });

  const countryRows = await prisma.country.findMany();
  const departmentRows = await prisma.department.findMany();
  const creator = await prisma.user.findUniqueOrThrow({ where: { email: 'admin@acme.local' } });

  for (let batchStart = 1; batchStart <= 10000; batchStart += 500) {
    const employees = [];
    for (let i = batchStart; i < batchStart + 500; i++) {
      const countryIndex = i % countryRows.length;
      const departmentIndex = i % departmentRows.length;
      const country = countryRows[countryIndex];
      const city = countries[countryIndex][2];
      const statusRoll = pseudoRandom(i, 2);
      const status: EmploymentStatus =
        statusRoll < 0.82 ? 'ACTIVE' : statusRoll < 0.91 ? 'INACTIVE' : statusRoll < 0.97 ? 'ON_LEAVE' : 'TERMINATED';
      const genderRoll = pseudoRandom(i, 4);
      const gender: Gender = genderRoll < 0.45 ? 'FEMALE' : genderRoll < 0.88 ? 'MALE' : 'PREFER_NOT_TO_SAY';
      const dayOffset = 100 + ((i * 37) % 4500);

      employees.push({
        employeeId: `ACME-${String(i).padStart(5, '0')}`,
        firstName: `Employee${i}`,
        lastName: lastNames[i % lastNames.length],
        email: `employee${i}@acme.example`,
        phone: `+1-555-${String(i % 10000).padStart(4, '0')}`,
        gender,
        dateOfBirth: new Date(Date.UTC(1965 + (i % 35), i % 12, 1 + (i % 28))),
        dateOfJoining: new Date(Date.UTC(2010 + (i % 15), i % 12, 1 + (i % 27))),
        countryId: country.id,
        city,
        departmentId: departmentRows[departmentIndex].id,
        designation: designations[i % designations.length],
        employmentStatus: status,
      });
    }

    await prisma.employee.createMany({ data: employees, skipDuplicates: true });

    const batch = await prisma.employee.findMany({
      where: { employeeId: { in: employees.map((employee) => employee.employeeId) } },
      select: { id: true, employeeId: true, countryId: true, departmentId: true },
    });

    const salaryRecords = batch.map((employee) => {
      const numericId = Number(employee.employeeId.replace('ACME-', ''));
      const country = countryRows.find((row) => row.id === employee.countryId)!;
      const currencyByCode: Record<string, Currency> = {
        US: 'USD', IN: 'INR', GB: 'GBP', DE: 'EUR', CA: 'CAD', AU: 'AUD', SG: 'SGD',
      };
      const base = 52000 + (numericId % 78000);
      return {
        employeeId: employee.id,
        baseSalary: base,
        currency: currencyByCode[country.code],
        payFrequency: 'ANNUAL' as PayFrequency,
        effectiveStart: new Date(Date.UTC(2024, 0, 1)),
        effectiveEnd: null,
        revisionReason: 'Initial seeded salary',
        createdById: creator.id,
      };
    });
    await prisma.salaryRecord.createMany({ data: salaryRecords, skipDuplicates: false });

    if (batchStart === 1) {
      const historyEmployees = batch.filter((_, index) => index % 5 === 0).slice(0, 100);
      for (const employee of historyEmployees) {
        await prisma.salaryRecord.updateMany({
          where: { employeeId: employee.id, effectiveEnd: null },
          data: { effectiveEnd: new Date(Date.UTC(2025, 0, 31)) },
        });
        const current = await prisma.salaryRecord.findFirst({ where: { employeeId: employee.id }, select: { baseSalary: true, currency: true } });
        if (current) {
          await prisma.salaryRecord.create({
            data: {
              employeeId: employee.id,
              baseSalary: (Number(current.baseSalary) * 1.08).toFixed(2),
              currency: current.currency,
              payFrequency: 'ANNUAL',
              effectiveStart: new Date(Date.UTC(2025, 1, 1)),
              effectiveEnd: null,
              revisionReason: 'Annual merit adjustment',
              createdById: creator.id,
            },
          });
        }
      }
    }
  }

  const employeeCount = await prisma.employee.count();
  if (employeeCount !== 10000) throw new Error(`Seed validation failed: expected 10000 employees, found ${employeeCount}`);
  console.log(`Seed complete: ${employeeCount} employees`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
