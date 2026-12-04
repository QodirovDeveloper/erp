import "dotenv/config";
import type { CookieOptions } from "express";

const UNIT_MS: Record<string, number> = {
  ms: 1,
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

function parseDurationToMs(
  value: string | undefined,
  fallbackMs: number,
): number {
  if (!value) return fallbackMs;

  const trimmed = value.trim();
  const numeric = Number(trimmed);
  if (!Number.isNaN(numeric) && numeric > 0) {
    return numeric;
  }

  const match = /^(\d+)\s*(ms|s|m|h|d)$/i.exec(trimmed);
  if (!match) return fallbackMs;

  const amount = Number(match[1]);
  const unit = match[2]!.toLowerCase();
  return amount * UNIT_MS[unit]!;
}

const isProduction = process.env["NODE_ENV"] === "production";

const baseCookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: isProduction,
  path: "/",
};

export const accessCookieOptions: CookieOptions = {
  ...baseCookieOptions,
  maxAge: parseDurationToMs(
    process.env["JWT_ACCESS_EXPIRES_IN"],
    24 * 60 * 60 * 1000,
  ),
};

export const refreshCookieOptions: CookieOptions = {
  ...baseCookieOptions,
  maxAge: parseDurationToMs(
    process.env["JWT_REFRESH_EXPIRES_IN"],
    7 * 24 * 60 * 60 * 1000,
  ),
};

export const clearCookieOptions: CookieOptions = baseCookieOptions;
