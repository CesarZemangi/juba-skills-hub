import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import session from "express-session";
import pgSession from "connect-pg-simple";
import path from "path";
import { env } from "./config/env";
import { prisma } from "./config/prisma";
import { authRouter } from "./routes/authRoutes";
import { dashboardRouter } from "./routes/dashboardRoutes";
import { coreRouter } from "./routes/coreRoutes";
import { errorHandler } from "./middleware/errorHandler";

const app = express();
const PgStore = pgSession(session);

app.use(helmet());
app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  })
);
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 300 }));
app.use(express.json({ limit: "2mb" }));

app.use(
  session({
    store: new PgStore({
      conString: env.DATABASE_URL,
      createTableIfMissing: true,
    }),
    name: env.SESSION_COOKIE_NAME,
    secret: env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: env.NODE_ENV === "production",
      maxAge: env.SESSION_MAX_AGE_MS,
    },
  })
);

app.use("/uploads", express.static(path.resolve(env.UPLOAD_DIR)));

app.get("/api/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", service: "JubaSkills Hub API" });
  } catch {
    res.status(503).json({ status: "degraded", service: "JubaSkills Hub API" });
  }
});

app.use("/api/auth", authRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api", coreRouter);

app.use(errorHandler);

app.listen(env.PORT, () => {
  console.log(`JubaSkills Hub API listening on port ${env.PORT}`);
});
