import { or } from "@prisma/orm-postgres/orm-client";
import type { ScalarUpdateInput } from "@prisma/orm-postgres/orm-client";
import jwt from "jsonwebtoken";
import type { Contract } from "../prisma/contract.d.ts";
import { db } from "../prisma/db.ts";
import { createHttpError } from "../utils/http-error.ts";

type EmployeeUpdateInput = ScalarUpdateInput<Contract, "Employee">;

const VALID_ROLES = [
  "SUPER_ADMIN",
  "BRANCH_MANAGER",
  "ADMIN",
  "SALES_MANAGER",
  "TEACHER",
  "ASSISTANT",
  "ACCOUNTANT",
  "DEVELOPER",
] as const;

const VALID_SALARY_TYPES = [
  "FIXED",
  "PERCENTAGE",
  "PER_HOUR",
  "HYBRID",
] as const;

const VALID_STATUSES = ["ACTIVE", "BLOCKED"] as const;

function sanitizeEmployee<T extends Record<string, unknown>>(employee: T) {
  const { password: _password, ...safeEmployee } = employee;
  return safeEmployee;
}

function parseEmployeeId(rawId: string | string[] | undefined): number {
  const value = Array.isArray(rawId) ? rawId[0] : rawId;
  if (!value || !/^\d+$/.test(value.trim())) {
    throw createHttpError(400, "Employee ID musbat butun son bo'lishi kerak");
  }
  const id = Number(value.trim());
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw createHttpError(400, "Employee ID yaroqsiz");
  }
  return id;
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export class EmployeerService {
  async getAllService(rawQuery: unknown = {}) {
    let query = db.orm.public.Employee.where((e) => e.deletedAt.isNull());

    if (isPlainObject(rawQuery)) {
      const search =
        typeof rawQuery["search"] === "string"
          ? rawQuery["search"].trim()
          : "";
      const role =
        typeof rawQuery["role"] === "string" ? rawQuery["role"].trim() : "";
      const salaryType =
        typeof rawQuery["salaryType"] === "string"
          ? rawQuery["salaryType"].trim()
          : "";
      const status =
        typeof rawQuery["status"] === "string"
          ? rawQuery["status"].trim()
          : "";

      if (role) {
        query = query.where((e) => e.role.eq(role));
      }

      if (salaryType) {
        query = query.where((e) => e.salaryType.eq(salaryType));
      }

      if (status) {
        query = query.where((e) => e.status.eq(status));
      }

      if (search) {
        const pattern = `%${escapeLikePattern(search)}%`;
        query = query.where((e) =>
          or(
            e.fullName.ilike(pattern),
            e.username.ilike(pattern),
            e.email.ilike(pattern),
            e.position.ilike(pattern),
            e.phone_number.ilike(pattern),
          ),
        );
      }
    }

    const employees = await query.orderBy((e) => e.id.desc()).all();
    return employees.map((emp) => sanitizeEmployee(emp));
  }

  async getMeService(token: string | undefined) {
    if (!token) {
      throw createHttpError(401, "Token topilmadi");
    }

    let payload: { id: number };
    try {
      payload = jwt.verify(
        token,
        process.env["JWT_ACCESS_SECRET"] as string,
      ) as { id: number };
    } catch {
      throw createHttpError(401, "Token yaroqsiz yoki muddati tugagan");
    }

    const user = await db.orm.public.Employee.whereUnique({
      id: payload.id,
    }).first();

    if (!user || user.deletedAt !== null) {
      throw createHttpError(404, "Employee topilmadi");
    }

    if (user.status === "BLOCKED") {
      throw createHttpError(403, "Hisobingiz bloklangan");
    }

    return {
      id: user.id,
      fullName: user.fullName,
      username: user.username,
      email: user.email,
      phone_number: user.phone_number,
      avatarUrl: user.avatarUrl,
      role: user.role,
      position: user.position,
      specialization: user.specialization,
      bio: user.bio,
      hireDate: user.hireDate,
      salaryType: user.salaryType,
      baseSalary: user.baseSalary,
      percentageRate: user.percentageRate,
      status: user.status,
      lastLoginAt: user.lastLoginAt,
    };
  }

  async getByIdService(rawId: string) {
    const id = parseEmployeeId(rawId);
    const employee = await db.orm.public.Employee.where((e) => e.id.eq(id))
      .where((e) => e.deletedAt.isNull())
      .first();

    if (!employee) {
      throw createHttpError(404, "Employee topilmadi");
    }

    return sanitizeEmployee(employee);
  }

  async updateService(rawId: string, rawBody: unknown) {
    const id = parseEmployeeId(rawId);
    if (!isPlainObject(rawBody)) {
      throw createHttpError(400, "So'rov tanasi JSON obyekt bo'lishi kerak");
    }

    const existing = await this.getByIdService(String(id));
    const updateData: EmployeeUpdateInput = {};

    if (rawBody["fullName"] !== undefined) {
      if (
        typeof rawBody["fullName"] !== "string" ||
        !rawBody["fullName"].trim()
      ) {
        throw createHttpError(400, "fullName bo'sh bo'lishi mumkin emas");
      }
      updateData.fullName = rawBody["fullName"].trim();
    }

    if (rawBody["email"] !== undefined) {
      if (rawBody["email"] === null || rawBody["email"] === "") {
        updateData.email = null;
      } else if (typeof rawBody["email"] === "string") {
        const email = rawBody["email"].trim();
        if (email !== existing.email) {
          const dup = await db.orm.public.Employee.where({ email }).first();
          if (dup && dup.id !== id) {
            throw createHttpError(
              409,
              "Bunday email bilan employee tizimda mavjud",
            );
          }
        }
        updateData.email = email;
      } else {
        throw createHttpError(400, "email matn ko'rinishida bo'lishi kerak");
      }
    }

    if (rawBody["phone_number"] !== undefined) {
      if (
        typeof rawBody["phone_number"] !== "string" ||
        !rawBody["phone_number"].trim()
      ) {
        throw createHttpError(400, "phone_number bo'sh bo'lishi mumkin emas");
      }
      updateData.phone_number = rawBody["phone_number"].trim();
    }

    if (rawBody["role"] !== undefined) {
      if (
        typeof rawBody["role"] !== "string" ||
        !VALID_ROLES.includes(rawBody["role"] as (typeof VALID_ROLES)[number])
      ) {
        throw createHttpError(400, "role qiymati noto'g'ri");
      }
      updateData.role = rawBody["role"];
    }

    if (rawBody["position"] !== undefined) {
      if (
        typeof rawBody["position"] !== "string" ||
        !rawBody["position"].trim()
      ) {
        throw createHttpError(400, "position bo'sh bo'lishi mumkin emas");
      }
      updateData.position = rawBody["position"].trim();
    }

    if (rawBody["specialization"] !== undefined) {
      updateData.specialization =
        typeof rawBody["specialization"] === "string" &&
        rawBody["specialization"].trim()
          ? rawBody["specialization"].trim()
          : null;
    }

    if (rawBody["bio"] !== undefined) {
      updateData.bio =
        typeof rawBody["bio"] === "string" && rawBody["bio"].trim()
          ? rawBody["bio"].trim()
          : null;
    }

    if (rawBody["avatarUrl"] !== undefined) {
      updateData.avatarUrl =
        typeof rawBody["avatarUrl"] === "string" && rawBody["avatarUrl"].trim()
          ? rawBody["avatarUrl"].trim()
          : null;
    }

    if (rawBody["hireDate"] !== undefined) {
      if (
        typeof rawBody["hireDate"] !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(rawBody["hireDate"].trim())
      ) {
        throw createHttpError(
          400,
          "hireDate YYYY-MM-DD formatida bo'lishi kerak",
        );
      }
      updateData.hireDate = rawBody["hireDate"].trim();
    }

    if (rawBody["salaryType"] !== undefined) {
      if (
        typeof rawBody["salaryType"] !== "string" ||
        !VALID_SALARY_TYPES.includes(
          rawBody["salaryType"] as (typeof VALID_SALARY_TYPES)[number],
        )
      ) {
        throw createHttpError(400, "salaryType qiymati noto'g'ri");
      }
      updateData.salaryType = rawBody["salaryType"];
    }

    if (rawBody["baseSalary"] !== undefined) {
      const num = Number(rawBody["baseSalary"]);
      if (!Number.isFinite(num) || num < 0) {
        throw createHttpError(400, "baseSalary manfiy bo'lmagan son bo'lishi kerak");
      }
      updateData.baseSalary = num.toFixed(2);
    }

    if (rawBody["percentageRate"] !== undefined) {
      const num = Number(rawBody["percentageRate"]);
      if (!Number.isFinite(num) || num < 0 || num > 100) {
        throw createHttpError(
          400,
          "percentageRate 0 dan 100 gacha bo'lishi kerak",
        );
      }
      updateData.percentageRate = num.toFixed(2);
    }

    if (rawBody["status"] !== undefined) {
      if (
        typeof rawBody["status"] !== "string" ||
        !VALID_STATUSES.includes(
          rawBody["status"] as (typeof VALID_STATUSES)[number],
        )
      ) {
        throw createHttpError(400, "status qiymati noto'g'ri");
      }
      updateData.status = rawBody["status"];
    }

    if (Object.keys(updateData).length === 0) {
      throw createHttpError(
        400,
        "Yangilash uchun kamida bitta maydon yuborilishi kerak",
      );
    }

    const updated = await db.orm.public.Employee.where((e) => e.id.eq(id))
      .where((e) => e.deletedAt.isNull())
      .update(updateData);

    if (!updated) {
      throw createHttpError(404, "Employee topilmadi");
    }

    return sanitizeEmployee(updated);
  }

  async deleteService(rawId: string, currentUserId?: number) {
    const id = parseEmployeeId(rawId);
    if (currentUserId !== undefined && currentUserId === id) {
      throw createHttpError(400, "O'zingizning hisobingizni o'chira olmaysiz");
    }

    await this.getByIdService(String(id));

    const deleted = await db.orm.public.Employee.where((e) => e.id.eq(id))
      .where((e) => e.deletedAt.isNull())
      .update({
        deletedAt: new Date(),
      });

    if (!deleted) {
      throw createHttpError(404, "Employee topilmadi");
    }

    return {
      id: deleted.id,
      deletedAt: deleted.deletedAt,
    };
  }
}

export default EmployeerService;
