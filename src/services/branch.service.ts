import { or } from "@prisma/orm-postgres/orm-client";
import type { CreateInput, ScalarUpdateInput } from "@prisma/orm-postgres/orm-client";
import type { Contract } from "../prisma/contract.d.ts";
import { db } from "../prisma/db.ts";
import type {
  IBranchListFilters,
  IBranchPaginationMeta,
} from "../types/branch.type.ts";
import { createHttpError } from "../utils/http-error.ts";

type BranchCreateInput = CreateInput<Contract, "Branch">;
type BranchUpdateInput = ScalarUpdateInput<Contract, "Branch">;

const MAX_NAME_LENGTH = 150;
const MAX_PHONE_LENGTH = 20;
const PHONE_REGEX = /^[+\d\s()-]{5,20}$/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

function parseRequiredText(
  value: unknown,
  fieldLabel: string,
  maxLength?: number,
): string {
  if (typeof value !== "string") {
    throw createHttpError(400, `${fieldLabel} matn ko'rinishida bo'lishi kerak`);
  }

  const trimmed = value.trim();
  if (!trimmed) {
    throw createHttpError(400, `${fieldLabel} bo'sh bo'lishi mumkin emas`);
  }

  if (maxLength !== undefined && trimmed.length > maxLength) {
    throw createHttpError(
      400,
      `${fieldLabel} uzunligi ${maxLength} ta belgidan oshmasligi kerak`,
    );
  }

  return trimmed;
}

function parsePhone(value: unknown): string | null {
  if (value === null) return null;
  if (typeof value !== "string") {
    throw createHttpError(400, "Telefon raqami matn ko'rinishida bo'lishi kerak");
  }

  const trimmed = value.trim();
  if (!trimmed) {
    throw createHttpError(400, "Telefon raqami bo'sh bo'lishi mumkin emas");
  }

  if (trimmed.length > MAX_PHONE_LENGTH || !PHONE_REGEX.test(trimmed)) {
    throw createHttpError(
      400,
      "Telefon raqami formati noto'g'ri (5-20 ta belgi, masalan: +998901234567)",
    );
  }

  return trimmed;
}

function parseCoordinate(
  value: unknown,
  fieldName: "latitude" | "longitude",
): string | null {
  if (value === null) return null;

  let num: number;
  if (typeof value === "number") {
    num = value;
  } else if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) {
      throw createHttpError(400, `${fieldName} bo'sh bo'lishi mumkin emas`);
    }
    num = Number(trimmed);
  } else {
    throw createHttpError(
      400,
      `${fieldName} son yoki sonli matn ko'rinishida bo'lishi kerak`,
    );
  }

  const [min, max] = fieldName === "latitude" ? [-90, 90] : [-180, 180];
  if (!Number.isFinite(num) || num < min || num > max) {
    throw createHttpError(
      400,
      `${fieldName} ${min} dan ${max} gacha bo'lgan haqiqiy son bo'lishi kerak`,
    );
  }

  return num.toFixed(6);
}

function parseBoolean(value: unknown, fieldName: string): boolean {
  if (typeof value !== "boolean") {
    throw createHttpError(
      400,
      `${fieldName} mantiqiy (true/false) qiymat bo'lishi kerak`,
    );
  }
  return value;
}

function parsePositiveIntQuery(value: unknown, fieldName: string): number {
  const str = typeof value === "string" ? value.trim() : String(value);
  if (!/^\d+$/.test(str)) {
    throw createHttpError(400, `${fieldName} musbat butun son bo'lishi kerak`);
  }
  const parsed = Number(str);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw createHttpError(400, `${fieldName} 1 dan katta yoki teng bo'lishi kerak`);
  }
  return parsed;
}

export function parseBranchId(rawId: string | string[] | undefined): number {
  const value = Array.isArray(rawId) ? rawId[0] : rawId;
  if (!value || !/^\d+$/.test(value.trim())) {
    throw createHttpError(400, "Branch ID musbat butun son bo'lishi kerak");
  }
  const id = Number(value.trim());
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw createHttpError(400, "Branch ID yaroqsiz");
  }
  return id;
}

function parseListFilters(rawQuery: unknown): IBranchListFilters {
  if (!isPlainObject(rawQuery)) {
    return {};
  }

  const filters: IBranchListFilters = {};

  if (typeof rawQuery["search"] === "string" && rawQuery["search"].trim()) {
    filters.search = rawQuery["search"].trim();
  }

  if (rawQuery["isActive"] !== undefined && rawQuery["isActive"] !== "") {
    const rawActive = String(rawQuery["isActive"]).trim().toLowerCase();
    if (rawActive === "true") {
      filters.isActive = true;
    } else if (rawActive === "false") {
      filters.isActive = false;
    } else {
      throw createHttpError(
        400,
        "isActive parametri 'true' yoki 'false' bo'lishi kerak",
      );
    }
  }

  if (rawQuery["page"] !== undefined && rawQuery["page"] !== "") {
    filters.page = parsePositiveIntQuery(rawQuery["page"], "page");
  }

  if (rawQuery["limit"] !== undefined && rawQuery["limit"] !== "") {
    const limit = parsePositiveIntQuery(rawQuery["limit"], "limit");
    if (limit > 100) {
      throw createHttpError(400, "limit 100 dan oshmasligi kerak");
    }
    filters.limit = limit;
  }

  return filters;
}

function buildFilteredQuery(filters: IBranchListFilters) {
  let query = db.orm.public.Branch.where((b) => b.deletedAt.isNull());

  if (filters.isActive !== undefined) {
    const active = filters.isActive;
    query = query.where((b) => b.isActive.eq(active));
  }

  if (filters.search) {
    const pattern = `%${escapeLikePattern(filters.search)}%`;
    query = query.where((b) =>
      or(
        b.name.ilike(pattern),
        b.address.ilike(pattern),
        b.phone.ilike(pattern),
      ),
    );
  }

  return query;
}

export class BranchService {
  async create(rawBody: unknown) {
    if (!isPlainObject(rawBody)) {
      throw createHttpError(400, "So'rov tanasi JSON obyekt bo'lishi kerak");
    }

    const payload: BranchCreateInput = {
      name: parseRequiredText(rawBody["name"], "Filial nomi", MAX_NAME_LENGTH),
      address: parseRequiredText(rawBody["address"], "Filial manzili"),
    };

    if (rawBody["phone"] !== undefined) {
      payload.phone = parsePhone(rawBody["phone"]);
    }

    if (rawBody["latitude"] !== undefined) {
      payload.latitude = parseCoordinate(rawBody["latitude"], "latitude");
    }

    if (rawBody["longitude"] !== undefined) {
      payload.longitude = parseCoordinate(rawBody["longitude"], "longitude");
    }

    if (rawBody["isActive"] !== undefined) {
      payload.isActive = parseBoolean(rawBody["isActive"], "isActive");
    }

    return db.orm.public.Branch.create(payload);
  }

  async getAll(rawQuery: unknown): Promise<{
    branches: Awaited<ReturnType<ReturnType<typeof buildFilteredQuery>["all"]>>;
    meta: IBranchPaginationMeta;
  }> {
    const filters = parseListFilters(rawQuery);
    const hasPagination =
      filters.page !== undefined || filters.limit !== undefined;
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;

    const [{ total }, branches] = await Promise.all([
      buildFilteredQuery(filters).aggregate((a) => ({ total: a.count() })),
      hasPagination
        ? buildFilteredQuery(filters)
            .orderBy((b) => b.id.desc())
            .limit(limit)
            .offset((page - 1) * limit)
            .all()
        : buildFilteredQuery(filters)
            .orderBy((b) => b.id.desc())
            .all(),
    ]);

    const effectiveLimit = hasPagination ? limit : Math.max(total, 1);

    return {
      branches,
      meta: {
        total,
        page: hasPagination ? page : 1,
        limit: hasPagination ? limit : total,
        totalPages: total === 0 ? 0 : Math.ceil(total / effectiveLimit),
      },
    };
  }

  async getById(id: number) {
    const branch = await db.orm.public.Branch.where((b) => b.id.eq(id))
      .where((b) => b.deletedAt.isNull())
      .first();

    if (!branch) {
      throw createHttpError(404, "Filial topilmadi");
    }

    return branch;
  }

  async update(id: number, rawBody: unknown) {
    if (!isPlainObject(rawBody)) {
      throw createHttpError(400, "So'rov tanasi JSON obyekt bo'lishi kerak");
    }

    await this.getById(id);

    const updatePayload: BranchUpdateInput = {};

    if (rawBody["name"] !== undefined) {
      updatePayload.name = parseRequiredText(
        rawBody["name"],
        "Filial nomi",
        MAX_NAME_LENGTH,
      );
    }

    if (rawBody["address"] !== undefined) {
      updatePayload.address = parseRequiredText(
        rawBody["address"],
        "Filial manzili",
      );
    }

    if (rawBody["phone"] !== undefined) {
      updatePayload.phone = parsePhone(rawBody["phone"]);
    }

    if (rawBody["latitude"] !== undefined) {
      updatePayload.latitude = parseCoordinate(
        rawBody["latitude"],
        "latitude",
      );
    }

    if (rawBody["longitude"] !== undefined) {
      updatePayload.longitude = parseCoordinate(
        rawBody["longitude"],
        "longitude",
      );
    }

    if (rawBody["isActive"] !== undefined) {
      updatePayload.isActive = parseBoolean(rawBody["isActive"], "isActive");
    }

    if (Object.keys(updatePayload).length === 0) {
      throw createHttpError(
        400,
        "Yangilash uchun kamida bitta maydon yuborilishi kerak",
      );
    }

    const updated = await db.orm.public.Branch.where((b) => b.id.eq(id))
      .where((b) => b.deletedAt.isNull())
      .update(updatePayload);

    if (!updated) {
      throw createHttpError(404, "Filial topilmadi");
    }

    return updated;
  }

  async delete(id: number) {
    await this.getById(id);

    const deleted = await db.orm.public.Branch.where((b) => b.id.eq(id))
      .where((b) => b.deletedAt.isNull())
      .update({
        deletedAt: new Date(),
      });

    if (!deleted) {
      throw createHttpError(404, "Filial topilmadi");
    }

    return deleted;
  }
}

export default new BranchService();
