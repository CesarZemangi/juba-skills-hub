import { Router } from "express";
import { z } from "zod";
import { AttendanceStatus, CourseStatus, EnrollmentStatus, Gender } from "@prisma/client";
import { prisma } from "../config/prisma";
import { requireAuth, requireRoles } from "../middleware/auth";
import { recordAudit } from "../services/auditService";

export const coreRouter = Router();

// Departments
coreRouter.get("/departments", requireAuth, async (_req, res, next) => {
  try {
    const items = await prisma.department.findMany({ orderBy: { name: "asc" } });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

coreRouter.post("/departments", requireAuth, requireRoles("SUPER_ADMIN", "ADMINISTRATOR"), async (req, res, next) => {
  try {
    const schema = z.object({ name: z.string().min(2), code: z.string().min(2), description: z.string().optional() });
    const data = schema.parse(req.body);
    const item = await prisma.department.create({ data });
    await recordAudit({ actorId: req.session.user?.id, action: "CREATE", entity: "Department", entityId: item.id });
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

// Students
coreRouter.get("/students", requireAuth, requireRoles("SUPER_ADMIN", "ADMINISTRATOR", "REGISTRAR", "FINANCE_OFFICER", "INSTRUCTOR"), async (req, res, next) => {
  try {
    const q = String(req.query.q || "").trim();
    const items = await prisma.student.findMany({
      where: q
        ? {
            OR: [
              { studentNumber: { contains: q, mode: "insensitive" } },
              { firstName: { contains: q, mode: "insensitive" } },
              { lastName: { contains: q, mode: "insensitive" } },
            ],
          }
        : undefined,
      include: { department: true, user: { select: { email: true, isActive: true } } },
      orderBy: { createdAt: "desc" },
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

coreRouter.post("/students", requireAuth, requireRoles("SUPER_ADMIN", "ADMINISTRATOR", "REGISTRAR"), async (req, res, next) => {
  try {
    const schema = z.object({
      email: z.string().email(),
      passwordHash: z.string().min(8),
      firstName: z.string().min(1),
      middleName: z.string().optional(),
      lastName: z.string().min(1),
      gender: z.nativeEnum(Gender),
      dateOfBirth: z.string(),
      phone: z.string().optional(),
      address: z.string().optional(),
      emergencyContact: z.string().optional(),
      departmentId: z.string().optional(),
    });
    const parsed = schema.parse(req.body);
    const settings = await prisma.institutionSetting.findFirst();
    const prefix = settings?.admissionPrefix || "JNVC";
    const count = await prisma.student.count();
    const studentNumber = `${prefix}-${new Date().getFullYear()}-${String(count + 1).padStart(4, "0")}`;

    const studentRole = await prisma.role.findUniqueOrThrow({ where: { code: "STUDENT" } });
    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: parsed.email.toLowerCase().trim(),
          passwordHash: parsed.passwordHash,
          fullName: `${parsed.firstName} ${parsed.lastName}`,
          phone: parsed.phone,
          roleId: studentRole.id,
        },
      });
      return tx.student.create({
        data: {
          userId: user.id,
          studentNumber,
          firstName: parsed.firstName,
          middleName: parsed.middleName,
          lastName: parsed.lastName,
          gender: parsed.gender,
          dateOfBirth: new Date(parsed.dateOfBirth),
          address: parsed.address,
          emergencyContact: parsed.emergencyContact,
          departmentId: parsed.departmentId,
          status: EnrollmentStatus.ACTIVE,
        },
      });
    });

    await recordAudit({ actorId: req.session.user?.id, action: "CREATE", entity: "Student", entityId: created.id });
    res.status(201).json({ item: created });
  } catch (err) {
    next(err);
  }
});

// Courses
coreRouter.get("/courses", requireAuth, async (_req, res, next) => {
  try {
    const items = await prisma.course.findMany({
      include: { department: true, instructor: { include: { user: { select: { fullName: true } } } }, modules: { include: { lessons: true } } },
      orderBy: { createdAt: "desc" },
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

coreRouter.post("/courses", requireAuth, requireRoles("SUPER_ADMIN", "ADMINISTRATOR"), async (req, res, next) => {
  try {
    const schema = z.object({
      title: z.string().min(2),
      code: z.string().min(2),
      description: z.string().optional(),
      durationText: z.string().optional(),
      capacity: z.coerce.number().int().min(1).default(30),
      tuitionFee: z.coerce.number().min(0),
      currency: z.enum(["SSP", "USD"]).default("SSP"),
      departmentId: z.string().min(1),
      instructorId: z.string().optional(),
      status: z.nativeEnum(CourseStatus).default(CourseStatus.PUBLISHED),
    });
    const data = schema.parse(req.body);
    const item = await prisma.course.create({ data });
    await recordAudit({ actorId: req.session.user?.id, action: "CREATE", entity: "Course", entityId: item.id });
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

// Enrollments
coreRouter.get("/enrollments", requireAuth, async (_req, res, next) => {
  try {
    const items = await prisma.enrollment.findMany({
      include: { student: true, course: true, academicYear: true },
      orderBy: { enrolledAt: "desc" },
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

coreRouter.post("/enrollments", requireAuth, requireRoles("SUPER_ADMIN", "ADMINISTRATOR", "REGISTRAR"), async (req, res, next) => {
  try {
    const schema = z.object({
      studentId: z.string().min(1),
      courseId: z.string().min(1),
      academicYearId: z.string().min(1),
    });
    const data = schema.parse(req.body);
    const course = await prisma.course.findUniqueOrThrow({ where: { id: data.courseId } });
    const activeCount = await prisma.enrollment.count({
      where: { courseId: data.courseId, academicYearId: data.academicYearId, status: { in: ["APPROVED", "ACTIVE"] } },
    });
    if (activeCount >= course.capacity) {
      return res.status(409).json({ error: "Course capacity reached" });
    }
    const item = await prisma.enrollment.create({ data: { ...data, status: EnrollmentStatus.APPROVED } });
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

// Attendance
coreRouter.post("/attendance/sessions", requireAuth, requireRoles("SUPER_ADMIN", "ADMINISTRATOR", "INSTRUCTOR"), async (req, res, next) => {
  try {
    const schema = z.object({
      courseId: z.string().min(1),
      date: z.string(),
      topic: z.string().optional(),
      records: z.array(z.object({ studentId: z.string(), status: z.nativeEnum(AttendanceStatus), notes: z.string().optional() })),
    });
    const parsed = schema.parse(req.body);
    const session = await prisma.attendanceSession.create({
      data: {
        courseId: parsed.courseId,
        date: new Date(parsed.date),
        topic: parsed.topic,
        records: { create: parsed.records },
      },
      include: { records: true },
    });
    res.status(201).json({ item: session });
  } catch (err) {
    next(err);
  }
});

// Finance - Invoices & Payments
coreRouter.post("/invoices", requireAuth, requireRoles("SUPER_ADMIN", "ADMINISTRATOR", "FINANCE_OFFICER"), async (req, res, next) => {
  try {
    const schema = z.object({
      studentId: z.string().min(1),
      description: z.string().min(2),
      amount: z.coerce.number().positive(),
      discount: z.coerce.number().min(0).default(0),
      currency: z.enum(["SSP", "USD"]).default("SSP"),
      dueDate: z.string(),
    });
    const parsed = schema.parse(req.body);
    const count = await prisma.invoice.count();
    const invoiceNo = `INV-${new Date().getFullYear()}-${String(count + 1).padStart(5, "0")}`;
    const item = await prisma.invoice.create({
      data: { ...parsed, invoiceNo, dueDate: new Date(parsed.dueDate) },
    });
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

coreRouter.post("/payments", requireAuth, requireRoles("SUPER_ADMIN", "ADMINISTRATOR", "FINANCE_OFFICER"), async (req, res, next) => {
  try {
    const schema = z.object({
      invoiceId: z.string().min(1),
      amount: z.coerce.number().positive(),
      method: z.string().min(2),
      reference: z.string().optional(),
    });
    const parsed = schema.parse(req.body);
    const invoice = await prisma.invoice.findUniqueOrThrow({ where: { id: parsed.invoiceId } });
    const count = await prisma.payment.count();
    const receiptNo = `RCPT-${new Date().getFullYear()}-${String(count + 1).padStart(5, "0")}`;
    const item = await prisma.payment.create({
      data: {
        invoiceId: invoice.id,
        studentId: invoice.studentId,
        amount: parsed.amount,
        currency: invoice.currency,
        method: parsed.method,
        reference: parsed.reference,
        receiptNo,
        recordedById: req.session.user?.id,
      },
    });
    await recordAudit({ actorId: req.session.user?.id, action: "PAYMENT", entity: "Payment", entityId: item.id });
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

// Certificates - Verification (public) & Issuance (authorized)
coreRouter.get("/certificates/verify/:certificateNo", async (req, res, next) => {
  try {
    const cert = await prisma.certificate.findUnique({
      where: { certificateNo: req.params.certificateNo },
      include: { student: { select: { firstName: true, lastName: true, studentNumber: true } }, course: { select: { title: true, code: true } } },
    });
    if (!cert) return res.status(404).json({ valid: false, error: "Certificate not found" });
    return res.json({ valid: cert.isValid, certificate: cert });
  } catch (err) {
    next(err);
  }
});

// Users - User Management
coreRouter.get("/users", requireAuth, requireRoles("SUPER_ADMIN", "ADMINISTRATOR"), async (_req, res, next) => {
  try {
    const items = await prisma.user.findMany({
      include: { role: true, student: true, instructor: true },
      orderBy: { createdAt: "desc" },
    });
    res.json({
      items: items.map((u) => ({
        id: u.id,
        email: u.email,
        fullName: u.fullName,
        phone: u.phone,
        role: u.role.code,
        roleName: u.role.name,
        isActive: u.isActive,
        studentId: u.student?.id ?? null,
        instructorId: u.instructor?.id ?? null,
        createdAt: u.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// Notifications
coreRouter.get("/notifications", requireAuth, async (req, res, next) => {
  try {
    const sessionUser = (req.session as any).user;
    const items = await prisma.notification.findMany({
      where: { userId: sessionUser.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
    res.json({
      items,
      unreadCount: items.filter((n) => !n.isRead).length,
    });
  } catch (err) {
    next(err);
  }
});

// Audit logs - Recent system activities
coreRouter.get("/audit-logs", requireAuth, requireRoles("SUPER_ADMIN", "ADMINISTRATOR"), async (_req, res, next) => {
  try {
    const items = await prisma.auditLog.findMany({
      include: { actor: { select: { fullName: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    res.json({
      items: items.map((a) => ({
        id: a.id,
        action: a.action,
        entity: a.entity,
        entityId: a.entityId,
        actor: a.actor?.fullName ?? "System",
        actorEmail: a.actor?.email,
        createdAt: a.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// Academic Years - Programmes
coreRouter.get("/academic-years", requireAuth, async (_req, res, next) => {
  try {
    const items = await prisma.academicYear.findMany({
      include: { terms: true },
      orderBy: { name: "desc" },
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

// Settings
coreRouter.get("/settings", requireAuth, async (_req, res, next) => {
  try {
    const settings = await prisma.institutionSetting.findFirst();
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

coreRouter.put("/settings", requireAuth, requireRoles("SUPER_ADMIN", "ADMINISTRATOR"), async (req, res, next) => {
  try {
    const current = await prisma.institutionSetting.findFirst();
    if (!current) return res.status(404).json({ error: "Settings not initialized" });
    const schema = z.object({
      institutionName: z.string().min(2).optional(),
      defaultCurrency: z.enum(["SSP", "USD"]).optional(),
      sspToUsdRate: z.coerce.number().positive().nullable().optional(),
      minCompletionPct: z.coerce.number().int().min(0).max(100).optional(),
      minAssessmentScore: z.coerce.number().min(0).max(100).optional(),
    });
    const data = schema.parse(req.body);
    const updated = await prisma.institutionSetting.update({ where: { id: current.id }, data });
    await recordAudit({ actorId: req.session.user?.id, action: "UPDATE", entity: "InstitutionSetting", entityId: updated.id });
    res.json({ settings: updated });
  } catch (err) {
    next(err);
  }
});
