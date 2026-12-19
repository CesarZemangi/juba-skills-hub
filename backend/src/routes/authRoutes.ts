import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { requireAuth } from "../middleware/auth";
import { recordAudit } from "../services/auditService";
import { env } from "../config/env";

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: { role: true, student: true, instructor: true },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ error: "Invalid credentials or inactive account" });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid credentials or inactive account" });
    }

    req.session.user = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role.code,
    };

    await recordAudit({ actorId: user.id, action: "LOGIN", entity: "User", entityId: user.id });

    return res.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role.code,
        studentId: user.student?.id ?? null,
        instructorId: user.instructor?.id ?? null,
      },
    });
  } catch (err) {
    return next(err);
  }
});

authRouter.post("/logout", requireAuth, async (req, res) => {
  const actorId = req.session.user?.id;
  await recordAudit({ actorId, action: "LOGOUT", entity: "User", entityId: actorId });
  req.session.destroy(() => {
    res.clearCookie(env.SESSION_COOKIE_NAME);
    res.json({ message: "Logged out" });
  });
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const sessionUser = req.session.user!;
  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    include: { role: true, student: true, instructor: true },
  });
  if (!user) return res.status(404).json({ error: "User not found" });

  return res.json({
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role.code,
      studentId: user.student?.id ?? null,
      instructorId: user.instructor?.id ?? null,
    },
  });
});
