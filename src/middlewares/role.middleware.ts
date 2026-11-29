import type { NextFunction, Request, Response } from "express";
import type { EmployeeRole } from "../types/employees.type.ts";
import { createHttpError } from "../utils/http-error.ts";

/**
 * Restricts route access to authenticated users holding one of the allowed roles.
 */
export const roleMiddleware = (
  ...allowedRoles: Array<EmployeeRole | EmployeeRole[]>
) => {
  const roles = allowedRoles.flat();

  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(createHttpError(401, "Avtorizatsiyadan o'tilmagan"));
      return;
    }

    if (!roles.includes(req.user.role)) {
      next(
        createHttpError(
          403,
          `Sizda bu amalni bajarish uchun ruxsat yo'q. Talab qilinadigan rol: ${roles.join(", ")}`,
        ),
      );
      return;
    }

    next();
  };
};

export default roleMiddleware;
