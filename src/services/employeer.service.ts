import jwt from "jsonwebtoken";
import { db } from "../prisma/db.ts";

export class EmployeerService {
  async getAllService() {
    return [];
  }

  async getMeService(token: string | undefined) {
    if (!token) {
      throw {
        status: false,
        status_code: 401,
        error: {
          message: "Token topilmadi",
        },
      };
    }

    let payload: { id: number };
    try {
      payload = jwt.verify(
        token,
        process.env["JWT_ACCESS_SECRET"] as string,
      ) as { id: number };
    } catch {
      throw {
        status: false,
        status_code: 401,
        error: {
          message: "Token yaroqsiz yoki muddati tugagan",
        },
      };
    }

    const user = await db.orm.public.Employee.whereUnique({
      id: payload.id,
    }).first();

    if (!user || user.deletedAt !== null) {
      throw {
        status: false,
        status_code: 404,
        error: {
          message: "Employee topilmadi",
        },
      };
    }

    if (user.status === "BLOCKED") {
      throw {
        status: false,
        status_code: 403,
        error: {
          message: "Hisobingiz bloklangan",
        },
      };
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

  async getByIdService(id: string) {
    return { id };
  }

  async updateService(id: string, data: Record<string, unknown>) {
    return { id, ...data };
  }

  async deleteService(id: string) {
    return { id };
  }
}

export default EmployeerService;
