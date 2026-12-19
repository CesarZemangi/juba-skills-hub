import { Router } from "express";
import { z } from "zod";
import { EnrollmentStatus, RoleCode } from "@prisma/client";
import { prisma } from "../config/prisma";
import { requireAuth, requireRoles } from "../middleware/auth";

export const dashboardRouter = Router();

// ---------- Helpers ----------

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Administrator",
  ADMINISTRATOR: "Administrator",
  REGISTRAR: "Registrar",
  FINANCE_OFFICER: "Finance Officer",
  INSTRUCTOR: "Instructor",
  STUDENT: "Student",
};

async function countUsersByRoles(codes: RoleCode[]) {
  return prisma.user.count({ where: { role: { code: { in: codes } } } });
}

async function enrollmentStats() {
  const total = await prisma.enrollment.count();
  const byStatus = await prisma.enrollment.groupBy({
    by: ["status"],
    _count: { status: true },
  });
  const stats: Record<string, number> = {};
  for (const b of byStatus) {
    stats[b.status] = b._count.status;
  }
  return { total, byStatus: stats };
}

// ---------- Super Admin ----------

dashboardRouter.get(
  "/super-admin",
  requireAuth,
  requireRoles("SUPER_ADMIN"),
  async (_req, res, next) => {
    try {
      const [
        totalStudents,
        totalInstructors,
        totalDepartments,
        totalProgrammes,
        totalCourses,
        currentYear,
        enrollmentStatsResult,
        recentStudents,
        recentActivities,
        notifications,
      ] = await Promise.all([
        prisma.student.count(),
        prisma.instructor.count(),
        prisma.department.count(),
        prisma.academicYear.count(),
        prisma.course.count(),
        prisma.academicYear.findFirst({
          where: { isCurrent: true },
          include: { terms: true },
        }),
        enrollmentStats(),
        prisma.student.findMany({
          orderBy: { createdAt: "desc" },
          take: 6,
          select: {
            id: true,
            studentNumber: true,
            firstName: true,
            lastName: true,
            status: true,
            createdAt: true,
          },
        }),
        prisma.auditLog.findMany({
          orderBy: { createdAt: "desc" },
          take: 10,
          include: { actor: { select: { fullName: true, email: true } } },
        }),
        prisma.notification.findMany({
          orderBy: { createdAt: "desc" },
          take: 10,
          where: { isRead: false },
        }),
      ]);

      const adminAndStaff = await countUsersByRoles([
        "ADMINISTRATOR",
        "REGISTRAR",
        "FINANCE_OFFICER",
      ]);

      return res.json({
        role: "SUPER_ADMIN",
        metrics: {
          totalStudents,
          totalInstructors,
          totalAdministratorsAndStaff: adminAndStaff,
          totalDepartments,
          totalProgrammes,
          totalCourses,
        },
        activeAcademicYear: currentYear
          ? {
              id: currentYear.id,
              name: currentYear.name,
              terms: currentYear.terms.map((t) => t.name),
            }
          : null,
        enrollmentStats: enrollmentStatsResult,
        recentRegistrations: recentStudents,
        recentActivities: recentActivities.map((a) => ({
          id: a.id,
          action: a.action,
          entity: a.entity,
          actor: a.actor?.fullName ?? "System",
          actorEmail: a.actor?.email,
          createdAt: a.createdAt,
        })),
        systemNotifications: notifications.map((n) => ({
          id: n.id,
          title: n.title,
          message: n.message,
          isRead: n.isRead,
          createdAt: n.createdAt,
        })),
      });
    } catch (err) {
      next(err);
    }
  }
);

// ---------- Administrator ----------

dashboardRouter.get(
  "/administrator",
  requireAuth,
  requireRoles("SUPER_ADMIN", "ADMINISTRATOR"),
  async (_req, res, next) => {
    try {
      const [
        totalStudents,
        totalInstructors,
        totalDepartments,
        totalCourses,
        currentYear,
        recentStudents,
        recentActivities,
      ] = await Promise.all([
        prisma.student.count(),
        prisma.instructor.count(),
        prisma.department.count(),
        prisma.course.count(),
        prisma.academicYear.findFirst({ where: { isCurrent: true } }),
        prisma.student.findMany({
          orderBy: { createdAt: "desc" },
          take: 5,
          select: {
            id: true,
            studentNumber: true,
            firstName: true,
            lastName: true,
            status: true,
          },
        }),
        prisma.auditLog.findMany({
          orderBy: { createdAt: "desc" },
          take: 10,
          include: { actor: { select: { fullName: true } } },
        }),
      ]);

      return res.json({
        role: "ADMINISTRATOR",
        metrics: {
          totalStudents,
          totalInstructors,
          totalDepartments,
          totalCourses,
        },
        activeAcademicYear: currentYear?.name ?? null,
        recentRegistrations: recentStudents,
        recentActivities: recentActivities.map((a) => ({
          id: a.id,
          action: a.action,
          entity: a.entity,
          actor: a.actor?.fullName ?? "System",
          createdAt: a.createdAt,
        })),
      });
    } catch (err) {
      next(err);
    }
  }
);

// ---------- Registrar ----------

dashboardRouter.get(
  "/registrar",
  requireAuth,
  requireRoles("SUPER_ADMIN", "ADMINISTRATOR", "REGISTRAR"),
  async (_req, res, next) => {
    try {
      const [
        totalStudents,
        activeStudents,
        pendingStudents,
        totalDepartments,
        totalEnrollments,
        recentStudents,
      ] = await Promise.all([
        prisma.student.count(),
        prisma.student.count({ where: { status: "ACTIVE" } }),
        prisma.student.count({ where: { status: "PENDING" } }),
        prisma.department.count(),
        prisma.enrollment.count(),
        prisma.student.findMany({
          orderBy: { createdAt: "desc" },
          take: 8,
          select: {
            id: true,
            studentNumber: true,
            firstName: true,
            lastName: true,
            status: true,
            createdAt: true,
          },
        }),
      ]);

      return res.json({
        role: "REGISTRAR",
        metrics: {
          totalStudents,
          activeStudents,
          pendingStudents,
          totalDepartments,
          totalEnrollments,
        },
        recentRegistrations: recentStudents,
      });
    } catch (err) {
      next(err);
    }
  }
);

// ---------- Finance Officer ----------

dashboardRouter.get(
  "/finance-officer",
  requireAuth,
  requireRoles("SUPER_ADMIN", "ADMINISTRATOR", "FINANCE_OFFICER"),
  async (_req, res, next) => {
    try {
      const [
        invoices,
        payments,
        totalInvoices,
        totalPayments,
        recentPayments,
      ] = await Promise.all([
        prisma.invoice.findMany({
          select: { amount: true, discount: true, currency: true, status: true },
        }),
        prisma.payment.findMany({
          select: { amount: true, currency: true, paidAt: true },
        }),
        prisma.invoice.count(),
        prisma.payment.count(),
        prisma.payment.findMany({
          orderBy: { paidAt: "desc" },
          take: 8,
          include: {
            student: { select: { firstName: true, lastName: true, studentNumber: true } },
          },
        }),
      ]);

      const billedByCurrency = invoices.reduce<Record<string, number>>(
        (acc, inv) => {
          const net = Number(inv.amount) - Number(inv.discount);
          acc[inv.currency] = (acc[inv.currency] || 0) + net;
          return acc;
        },
        {}
      );

      const collectedByCurrency = payments.reduce<Record<string, number>>(
        (acc, p) => {
          acc[p.currency] = (acc[p.currency] || 0) + Number(p.amount);
          return acc;
        },
        {}
      );

      return res.json({
        role: "FINANCE_OFFICER",
        metrics: {
          totalInvoices,
          totalPayments,
          billedByCurrency,
          collectedByCurrency,
          outstandingByCurrency: Object.fromEntries(
            Object.keys(billedByCurrency).map((c) => [
              c,
              Math.max(0, billedByCurrency[c] - (collectedByCurrency[c] || 0)),
            ])
          ),
        },
        recentPayments: recentPayments.map((p) => ({
          receiptNo: p.receiptNo,
          student: `${p.student.firstName} ${p.student.lastName}`,
          studentNumber: p.student.studentNumber,
          amount: Number(p.amount),
          currency: p.currency,
          paidAt: p.paidAt,
        })),
      });
    } catch (err) {
      next(err);
    }
  }
);

// ---------- Instructor ----------

dashboardRouter.get(
  "/instructor",
  requireAuth,
  requireRoles("SUPER_ADMIN", "ADMINISTRATOR", "INSTRUCTOR"),
  async (req, res, next) => {
    try {
      const instructor = await prisma.instructor.findUnique({
        where: { userId: (req.session as any).user?.id },
        include: {
          courses: {
            include: {
              _count: { select: { enrollments: true } },
              department: true,
            },
          },
          timetables: {
            include: { course: true, term: true },
            take: 5,
          },
        },
      });

      if (!instructor) {
        return res.status(404).json({ error: "Instructor profile not found" });
      }

      const totalCourses = instructor.courses.length;
      const totalEnrolledStudents = instructor.courses.reduce(
        (acc, c) => acc + c._count.enrollments,
        0
      );

      return res.json({
        role: "INSTRUCTOR",
        metrics: {
          totalCourses,
          totalEnrolledStudents,
          totalDepartments: new Set(
            instructor.courses.map((c) => c.departmentId)
          ).size,
        },
        myCourses: instructor.courses.map((c) => ({
          id: c.id,
          title: c.title,
          code: c.code,
          department: c.department.name,
          enrolledCount: c._count.enrollments,
        })),
        upcomingClasses: instructor.timetables.map((t) => ({
          id: t.id,
          course: t.course.title,
          dayOfWeek: t.dayOfWeek,
          startTime: t.startTime,
          endTime: t.endTime,
        })),
      });
    } catch (err) {
      next(err);
    }
  }
);

// ---------- Student ----------

dashboardRouter.get(
  "/student",
  requireAuth,
  requireRoles("SUPER_ADMIN", "ADMINISTRATOR", "REGISTRAR", "FINANCE_OFFICER", "INSTRUCTOR", "STUDENT"),
  async (req, res, next) => {
    try {
      const student = await prisma.student.findUnique({
        where: { userId: (req.session as any).user?.id },
        include: {
          enrollments: {
            include: { course: true, academicYear: true },
          },
          certificates: { include: { course: true } },
          attendance: {
            include: { session: { include: { course: true } } },
            take: 5,
            orderBy: { createdAt: "desc" },
          },
        },
      });

      if (!student) {
        return res.status(404).json({ error: "Student profile not found" });
      }

      const activeEnrollments = student.enrollments.filter(
        (e) => e.status === "ACTIVE" || e.status === "APPROVED"
      );

      return res.json({
        role: "STUDENT",
        metrics: {
          totalEnrollments: student.enrollments.length,
          activeEnrollments: activeEnrollments.length,
          totalCertificates: student.certificates.length,
        },
        myEnrollments: activeEnrollments.map((e) => ({
          id: e.id,
          course: e.course.title,
          courseCode: e.course.code,
          academicYear: e.academicYear.name,
          status: e.status,
        })),
        myCertificates: student.certificates.map((c) => ({
          id: c.id,
          certificateNo: c.certificateNo,
          course: c.course.title,
          isValid: c.isValid,
          issuedAt: c.issuedAt,
        })),
        recentAttendance: student.attendance.map((a) => ({
          course: a.session.course.title,
          status: a.status,
          date: a.session.date,
        })),
      });
    } catch (err) {
      next(err);
    }
  }
);

// ---------- Generic summary (existing, keep for compatibility) ----------

dashboardRouter.get("/summary", requireAuth, async (_req, res, next) => {
  try {
    const [
      totalStudents,
      activeStudents,
      totalInstructors,
      totalCourses,
      activeEnrollments,
      invoices,
      payments,
      recentStudents,
      recentPayments,
      announcements,
      currentYear,
    ] = await Promise.all([
      prisma.student.count(),
      prisma.student.count({ where: { status: "ACTIVE" } }),
      prisma.instructor.count(),
      prisma.course.count(),
      prisma.enrollment.count({ where: { status: { in: ["APPROVED", "ACTIVE"] } } }),
      prisma.invoice.findMany({ select: { amount: true, discount: true, currency: true } }),
      prisma.payment.findMany({
        select: { amount: true, currency: true, receiptNo: true, paidAt: true, method: true },
        orderBy: { paidAt: "desc" },
        take: 6,
      }),
      prisma.student.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        select: { id: true, studentNumber: true, firstName: true, lastName: true, status: true, admissionDate: true },
      }),
      prisma.payment.findMany({
        orderBy: { paidAt: "desc" },
        take: 6,
        include: { student: { select: { firstName: true, lastName: true, studentNumber: true } } },
      }),
      prisma.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
      prisma.academicYear.findFirst({ where: { isCurrent: true }, include: { terms: true } }),
    ]);

    const billedByCurrency = invoices.reduce<Record<string, number>>((acc, inv) => {
      const net = Number(inv.amount) - Number(inv.discount);
      acc[inv.currency] = (acc[inv.currency] || 0) + net;
      return acc;
    }, {});

    const allPayments = await prisma.payment.findMany({ select: { amount: true, currency: true } });
    const collectedByCurrency = allPayments.reduce<Record<string, number>>((acc, p) => {
      acc[p.currency] = (acc[p.currency] || 0) + Number(p.amount);
      return acc;
    }, {});

    const outstandingByCurrency: Record<string, number> = {};
    for (const currency of Object.keys(billedByCurrency)) {
      outstandingByCurrency[currency] = Math.max(0, billedByCurrency[currency] - (collectedByCurrency[currency] || 0));
    }

    return res.json({
      academicYear: currentYear?.name ?? null,
      activeTerms: currentYear?.terms.map((t) => t.name) ?? [],
      metrics: {
        totalStudents,
        activeStudents,
        totalInstructors,
        totalCourses,
        activeEnrollments,
        collectedByCurrency,
        outstandingByCurrency,
      },
      recentStudents,
      recentPayments,
      announcements,
    });
  } catch (err) {
    next(err);
  }
});
