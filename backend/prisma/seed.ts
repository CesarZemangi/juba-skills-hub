import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient, RoleCode, CurrencyCode } from "../src/generated/prisma";

const prisma = new PrismaClient();

async function main() {
  const roles = [
    { code: RoleCode.SUPER_ADMIN, name: "Super Administrator", description: "Full system access" },
    { code: RoleCode.ADMINISTRATOR, name: "Administrator", description: "Academic and institutional operations" },
    { code: RoleCode.REGISTRAR, name: "Registrar", description: "Admissions, records, and enrollments" },
    { code: RoleCode.FINANCE_OFFICER, name: "Finance Officer", description: "Fees, invoices, payments, and receipts" },
    { code: RoleCode.INSTRUCTOR, name: "Instructor", description: "Courses, LMS content, attendance, and grading" },
    { code: RoleCode.STUDENT, name: "Student", description: "Personal learning portal, assignments, and records" },
  ];

  for (const r of roles) {
    await prisma.role.upsert({
      where: { code: r.code },
      update: { name: r.name, description: r.description },
      create: r,
    });
  }

  const settingsCount = await prisma.institutionSetting.count();
  if (settingsCount === 0) {
    await prisma.institutionSetting.create({
      data: {
        institutionName: "Juba National Vocational Centre",
        location: "Juba, South Sudan",
        email: "info@jubaskills.edu.ss",
        address: "Hai Malakal, Juba, Central Equatoria, South Sudan",
        defaultCurrency: CurrencyCode.SSP,
        admissionPrefix: "JNVC",
        certificatePrefix: "CERT-JNVC",
        minCompletionPct: 80,
        minAssessmentScore: 50,
        externalPaymentsOn: false,
      },
    });
  }

  const adminEmail = process.env.SEED_SUPER_ADMIN_EMAIL || "admin@jubaskills.edu.ss";
  const adminPassword = process.env.SEED_SUPER_ADMIN_PASSWORD || "ChangeMe123!";
  const superAdminRole = await prisma.role.findUniqueOrThrow({ where: { code: RoleCode.SUPER_ADMIN } });
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      passwordHash,
      fullName: "System Super Administrator",
      roleId: superAdminRole.id,
      isActive: true,
    },
  });

  const yearName = "2026";
  const year = await prisma.academicYear.upsert({
    where: { name: yearName },
    update: { isCurrent: true },
    create: {
      name: yearName,
      startDate: new Date("2026-01-15T00:00:00Z"),
      endDate: new Date("2026-12-15T00:00:00Z"),
      isCurrent: true,
    },
  });

  const existingTerm = await prisma.academicTerm.findFirst({
    where: { academicYearId: year.id, name: "Term 1" },
  });
  if (!existingTerm) {
    await prisma.academicTerm.create({
      data: {
        name: "Term 1",
        startDate: new Date("2026-01-15T00:00:00Z"),
        endDate: new Date("2026-06-30T00:00:00Z"),
        isCurrent: true,
        academicYearId: year.id,
      },
    });
  }

  const departments = [
    { name: "Information & Communication Technology", code: "ICT", description: "IT and computer applications" },
    { name: "Electrical & Electronics", code: "ELEC", description: "Electrical installation and maintenance" },
    { name: "Construction & Civil Trades", code: "CONS", description: "Carpentry, plumbing, and masonry" },
    { name: "Mechanical & Automotive", code: "MECH", description: "Automotive mechanics and welding" },
  ];

  for (const d of departments) {
    await prisma.department.upsert({
      where: { code: d.code },
      update: { name: d.name, description: d.description },
      create: d,
    });
  }

  console.log("JubaSkills Hub seed completed.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
