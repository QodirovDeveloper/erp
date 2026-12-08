export type EmployeeRole =
  | "SUPER_ADMIN"
  | "BRANCH_MANAGER"
  | "ADMIN"
  | "SALES_MANAGER"
  | "TEACHER"
  | "ASSISTANT"
  | "ACCOUNTANT"
  | "DEVELOPER";

export type EmployeeSalaryType = "FIXED" | "PERCENTAGE" | "PER_HOUR" | "HYBRID";

export type EmployeeStatus = "ACTIVE" | "BLOCKED";

export interface IAuthUser {
  id: number;
  username: string;
  role: EmployeeRole;
}

export interface IEmployee {
  fullName: string;
  username: string;
  email?: string | null;
  avatarUrl?: string | null;
  role: EmployeeRole;
  phone_number: string;
  position: string;
  specialization: string | null;
  bio?: string | null;
  hireDate: string;
  salaryType: EmployeeSalaryType;
  baseSalary: string;
  percentageRate: string;
}
