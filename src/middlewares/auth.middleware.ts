import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { db } from "../prisma/db.ts";
import type { EmployeeRole } from "../types/employees.type.ts";
import { verifyAccessToken, type ITokenPayload } from "../utils/generate.token.ts";
import { createHttpError } from "../utils/http-error.ts";

/**
 * Verifies the Bearer JWT access token, loads the active employee from the database,
 * and attaches the authenticated user context to `req.user`.
 */
export const authMiddleware = async (
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      next(createHttpError(401, "Avtorizatsiya tokeni taqdim etilmagan"));
      return;
    }

    const parts = authHeader.trim().split(/\s+/);
    if (parts.length !== 2 || !/^Bearer$/i.test(parts[0]!) || !parts[1]) {
      next(
        createHttpError(
          401,
          "Token formati noto'g'ri. Bearer <token> ko'rinishida yuboring",
        ),
      );
      return;
    }

    let payload: ITokenPayload;
    try {
      payload = verifyAccessToken(parts[1]);
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        next(createHttpError(401, "Token muddati tugagan"));
        return;
      }
      if (error instanceof jwt.JsonWebTokenError) {
        next(createHttpError(401, "Yaroqsiz token"));
        return;
      }
      throw error;
    }

    const employeeId = Number(payload.id);
    if (
      !Number.isInteger(employeeId) ||
      employeeId <= 0 ||
      !payload.username ||
      !payload.role
    ) {
      next(createHttpError(401, "Token ma'lumotlari yaroqsiz"));
      return;
    }

    const employee = await db.orm.public.Employee.where({
      id: employeeId,
    }).first();

    if (!employee || employee.deletedAt !== null) {
      next(createHttpError(401, "Foydalanuvchi topilmadi"));
      return;
    }

    if (employee.status === "BLOCKED") {
      next(createHttpError(403, "Hisobingiz bloklangan"));
      return;
    }

    if (employee.status !== "ACTIVE") {
      next(createHttpError(403, "Hisobingiz faol emas"));
      return;
    }

    req.user = {
      id: employee.id,
      username: employee.username,
      role: employee.role as EmployeeRole,
    };

    next();
  } catch (error) {
    console.error("[AuthMiddleware Error]:", error);
    next(createHttpError(500, "Serverda ichki xatolik yuz berdi"));
  }
};

export default authMiddleware;
