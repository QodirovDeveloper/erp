import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { db } from "../prisma/db.ts";
import type { EmployeeRole } from "../types/employees.type.ts";
import { verifyAccessToken, type ITokenPayload } from "../utils/generate.token.ts";
import { createHttpError } from "../utils/http-error.ts";

function extractAccessToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader) {
    const parts = authHeader.trim().split(/\s+/);
    if (parts.length !== 2 || !/^Bearer$/i.test(parts[0]!) || !parts[1]) {
      throw createHttpError(
        401,
        "Token formati noto'g'ri. Bearer <token> ko'rinishida yuboring",
      );
    }
    return parts[1];
  }

  const cookieToken = req.cookies?.access_token;
  if (typeof cookieToken === "string" && cookieToken.trim().length > 0) {
    return cookieToken.trim();
  }

  return null;
}

/**
 * Verifies the JWT access token from Authorization Bearer header or `access_token` cookie,
 * loads the active employee from the database, and attaches auth context to the request.
 */
export const authMiddleware = async (
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const token = extractAccessToken(req);
    if (!token) {
      next(createHttpError(401, "Avtorizatsiya tokeni taqdim etilmagan"));
      return;
    }

    let payload: ITokenPayload;
    try {
      payload = verifyAccessToken(token);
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

    const role = employee.role as EmployeeRole;
    req.user = {
      id: employee.id,
      username: employee.username,
      role,
    };
    req.userRole = role;

    next();
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "status_code" in error
    ) {
      next(error);
      return;
    }
    console.error("[AuthMiddleware Error]:", error);
    next(createHttpError(500, "Serverda ichki xatolik yuz berdi"));
  }
};

export default authMiddleware;
