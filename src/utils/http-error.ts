import type { IERROR } from "../types/error.type.ts";

export function createHttpError(
  status_code: number,
  message: string,
  details?: unknown,
): IERROR {
  return {
    status: false,
    status_code,
    error: details !== undefined ? { message, details } : { message },
  };
}
