import type { CreateInput } from "@prisma/orm-postgres/orm-client";
import type { Contract } from "../prisma/contract.d.ts";
import type { IEmployee } from "../types/employees.type.ts";
import bcrypt from "bcrypt";
import { db } from "../prisma/db.ts";
import { generateUsername } from "../utils/generate.username.ts";
import { generatePassword } from "../utils/generate.password.ts";
import { generateTokens } from "../utils/generate.token.ts";
import { EskizService } from "./eskiz.service.ts";
import { MailService } from "./mail.service.ts";
import eskizProvierConfig from "../config/eskiz.sms.ts";
import mailConfig from "../config/mail.ts";

type EmployeeCreateInput = CreateInput<Contract, "Employee">;

function optionalTrimmed(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function optionalDecimal(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  const str = String(value).trim();
  if (!str) return undefined;
  const num = Number(str);
  if (!Number.isFinite(num)) {
    throw {
      status: false,
      status_code: 400,
      error: { message: "Sonli maydon qiymati noto'g'ri" },
    };
  }
  return num.toFixed(2);
}

export class AuthEmployeesService {
  private readonly eskizService = new EskizService();
  private readonly mailService = new MailService();

  async registerService(data: IEmployee) {
    const normalizedEmail = optionalTrimmed(data?.email) ?? null;

    if (normalizedEmail) {
      const existingByEmail = await db.orm.public.Employee.where({
        email: normalizedEmail,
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

    if (
      !data?.phone_number ||
      typeof data.phone_number !== "string" ||
      !data.phone_number.trim()
    ) {
      throw {
        status: false,
        status_code: 400,
        error: {
          message: "phone_number kiritilishi shart",
        },
      };
    }

    if (
      !data?.fullName ||
      typeof data.fullName !== "string" ||
      !data.fullName.trim()
    ) {
      throw {
        status: false,
        status_code: 400,
        error: {
          message: "fullName kiritilishi shart",
        },
      };
    }

    if (
      !data?.position ||
      typeof data.position !== "string" ||
      !data.position.trim()
    ) {
      throw {
        status: false,
        status_code: 400,
        error: {
          message: "position kiritilishi shart",
        },
      };
    }

    let username = generateUsername();
    while (await db.orm.public.Employee.where({ username }).first()) {
      username = generateUsername();
    }

    const password = generatePassword();
    const hashedPassword = await bcrypt.hash(password, 12);

    const payload: EmployeeCreateInput = {
      fullName: data.fullName.trim(),
      username,
      email: normalizedEmail,
      password: hashedPassword,
      avatarUrl: optionalTrimmed(data.avatarUrl) ?? null,
      role: data.role,
      position: data.position.trim(),
      phone_number: data.phone_number.trim(),
      specialization: optionalTrimmed(data.specialization) ?? null,
      bio: optionalTrimmed(data.bio) ?? null,
    };

    const hireDate = optionalTrimmed(data.hireDate);
    if (hireDate) {
      payload.hireDate = hireDate;
    }

    const salaryType = optionalTrimmed(data.salaryType);
    if (salaryType) {
      payload.salaryType = salaryType;
    }

    const baseSalary = optionalDecimal(data.baseSalary);
    if (baseSalary !== undefined) {
      payload.baseSalary = baseSalary;
    }

    const percentageRate = optionalDecimal(data.percentageRate);
    if (percentageRate !== undefined) {
      payload.percentageRate = percentageRate;
    }

    try {
      const created = await db.orm.public.Employee.create(payload);
      if (created.id) {
        const message = eskizProvierConfig.message(username, password);
        const notificationTasks: Array<{
          channel: string;
          promise: Promise<unknown>;
        }> = [
          {
            channel: "SMS",
            promise: this.eskizService.sendSms({
              from: eskizProvierConfig.from,
              message,
              mobile_phone: payload.phone_number,
            }),
          },
        ];

        if (normalizedEmail) {
          notificationTasks.push({
            channel: "Email",
            promise: this.mailService.sendMail({
              to: normalizedEmail,
              subject: mailConfig.subject,
              text: message,
              html: mailConfig.html(username, password),
            }),
          });
        }

        const results = await Promise.allSettled(
          notificationTasks.map((task) => task.promise),
        );

        results.forEach((result, index) => {
          if (result.status === "rejected") {
            const channel = notificationTasks[index]!.channel;
            const reason =
              result.reason instanceof Error
                ? result.reason.message
                : String(result.reason);
            console.error(`${channel} yuborishda xatolik: ${reason}`);
          }
        });
      }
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
