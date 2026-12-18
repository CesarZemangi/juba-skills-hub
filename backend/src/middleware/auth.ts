import { Request, Response, NextFunction } from "express";
import { RoleCode } from "../generated/prisma";

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: RoleCode;
}

declare module "express-session" {
  interface SessionData {
    user?: SessionUser;
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session?.user) {
    return res.status(401).json({ error: "Authentication required" });
  }
  return next();
}

export function requireRoles(...allowed: RoleCode[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = req.session?.user;
    if (!user) {
      return res.status(401).json({ error: "Authentication required" });
    }
    if (!allowed.includes(user.role)) {
      return res.status(403).json({ error: "Insufficient permissions" });
    }
    return next();
  };
}
