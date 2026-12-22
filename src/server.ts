import "./config/env.ts";
import express from "express";
import type { Request, Response, NextFunction } from "express";
import { Routes } from "./routes/index.ts";
import compression from "compression";
import cors from "cors";
import type { IERROR } from "./types/error.type.ts";
import { seedSuperAdmin } from "./seeds/employee.seeds.ts";
import cookieParser from "cookie-parser";

const app = express();
const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;

app.use(compression({ filter: shouldCompress }));
app.use(cookieParser());
app.use(
  cors({
    origin: ["http://localhost:4000", "http://localhost:5173"],
    credentials: true,
  }),
);
app.use(express.json());
app.use("/api/v1", Routes());

app.use(
  (
    err: Partial<IERROR> & { status?: number; type?: string; message?: string },
    _req: Request,
    res: Response,
    _next: NextFunction,
  ) => {
    if (
      err.type === "entity.parse.failed" ||
      (err instanceof SyntaxError && (err as { status?: number }).status === 400)
    ) {
      return res.status(400).json({
        status: false,
        error: {
          message: "JSON formati noto'g'ri",
        },
      });
    }

    const statusCode =
      typeof err.status_code === "number" ? err.status_code : 500;

    if (statusCode >= 500) {
      if (statusCode === 500 && !err.status_code) {
        console.error("Unhandled error:", err);
      }
      return res.status(statusCode).json({
        status: false,
        error: {
          message: "INTERNAL SERVER ERROR",
        },
      });
    }

    const body = { ...err };
    delete body.status_code;
    return res.status(statusCode).json(body);
  },
);

function shouldCompress(req: Request, res: Response) {
  if (req.headers["x-no-compression"]) {
    return false;
  }

  return compression.filter(req, res);
}

async function bootstrap() {
  await seedSuperAdmin();

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running on port ${PORT}: http://localhost:${PORT}`);
  });
}

bootstrap().catch((error) => {
  console.error("Server ishga tushirishda xatolik:", error);
  process.exit(1);
});
