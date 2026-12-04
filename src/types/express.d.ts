import type { EmployeeRole, IAuthUser } from "./employees.type.ts";

declare global {
  namespace Express {
    interface Request {
      user?: IAuthUser;
      userRole?: EmployeeRole;
    }
  }
}

export {};
