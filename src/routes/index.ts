import authEmployeesRouter from "./auth.employees.route.ts";
import authStudentRouter from "./auth.student.route.ts";
import branchRouter from "./branch.route.ts";

export const Routes = () => [
  authEmployeesRouter,
  authStudentRouter,
  branchRouter,
];
