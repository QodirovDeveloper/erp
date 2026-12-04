import type { EmployeeRole } from "../types/employees.type.ts";

export const allowedCreateEmployeRoles: readonly string[] = [
  "SUPER_ADMIN",
  "COORDINATOR",
  "DIRECTOR",
];

export const allowedBranchManageRoles: readonly EmployeeRole[] = [
  "SUPER_ADMIN",
  "DEVELOPER",
];
