import type { NextFunction, Request, Response } from "express";
import { allowedCreateEmployeRoles } from "../config/roles.ts";
import { createHttpError } from "../utils/http-error.ts";

/**
 * Restricts route access to authenticated users holding one of the allowed roles.
 */
export const roleMiddleware = (
  ...allowedRoles: Array<string | readonly string[]>
) => {
  const roles = allowedRoles.flat();

  return (req: Request, _res: Response, next: NextFunction): void => {
    const role = req.user?.role ?? req.userRole;
    if (!role) {
      next(createHttpError(401, "Avtorizatsiyadan o'tilmagan"));
      return;
    }

    if (!roles.includes(role)) {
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

export const RoleMiddleware = roleMiddleware(allowedCreateEmployeRoles);

export default roleMiddleware;
