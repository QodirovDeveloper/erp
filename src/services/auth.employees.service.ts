import type { IEmployee } from "../types/employees.type.ts";
import bcrypt from "bcrypt";
import { db } from "../prisma/db.ts";
import { generateUsername } from "../utils/generate.username.ts";
import { generatePassword } from "../utils/generate.password.ts";
import { generateTokens } from "../utils/generate.token.ts";

export class AuthEmployeesService {
  async registerService(data: IEmployee) {
    if (data.email) {
      const existingByEmail = await db.orm.public.Employee.where({
        email: data.email,
      }).first();

      if (existingByEmail) {
        throw {
          status: false,
          status_code: 409,
          error: {
            message: "Bunday email bilan employee tizimda mavjud",
          },
        };
      }
    }

    let username = generateUsername();
    while (await db.orm.public.Employee.where({ username }).first()) {
      username = generateUsername();
    }

    const password = generatePassword();
    const hashedPassword = await bcrypt.hash(password, 12);
    console.log(username, password);
    const payload = {
      ...data,
      username,
      password: hashedPassword,
    };

    try {
      const created = await db.orm.public.Employee.create(payload);
      return created.id;
    } catch (error) {
      console.error("Employee create error:", error);
      throw {
        status: false,
        status_code: 400,
        error: {
          message: "Employee yaratishda xatolik yuz berdi",
          details: error instanceof Error ? error.message : String(error),
        },
      };
    }
  }

  async loginService(data: { username?: string; password?: string }) {
    const { username, password } = data ?? {};

    if (!username || !password) {
      throw {
        status: false,
        status_code: 400,
        error: {
          message: "Username va parol kiritilishi shart",
        },
      };
    }

    const employee = await db.orm.public.Employee.where({ username }).first();

    if (!employee || employee.deletedAt !== null) {
      throw {
        status: false,
        status_code: 401,
        error: {
          message: "Username yoki parol noto'g'ri",
        },
      };
    }

    if (employee.status === "BLOCKED") {
      throw {
        status: false,
        status_code: 403,
        error: {
          message: "Hisobingiz bloklangan",
        },
      };
    }

    const isPasswordValid = await bcrypt.compare(password, employee.password);

    if (!isPasswordValid) {
      throw {
        status: false,
        status_code: 401,
        error: {
          message: "Username yoki parol noto'g'ri",
        },
      };
    }

    await db.orm.public.Employee.where({ id: employee.id }).update({
      lastLoginAt: new Date(),
    });

    const { accessToken, refreshToken } = generateTokens({
      id: employee.id,
      username: employee.username,
      role: employee.role,
    });

    return {
      accessToken,
      refreshToken,
    };
  }
}
