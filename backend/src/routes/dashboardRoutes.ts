import { Router } from "express";
import { prisma } from "../config/prisma";
import { requireAuth } from "../middleware/auth";

export const dashboardRouter = Router();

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
    return next(err);
  }
});
