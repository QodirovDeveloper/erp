import { Router } from "express";
import AuthEmployeesController from "../controllers/auth.employees.controller.ts";
import { authMiddleware } from "../middlewares/auth.middleware.ts";
import { roleMiddleware } from "../middlewares/role.middleware.ts";

const authEmployeesRouter = Router();

const authEmployessController = new AuthEmployeesController();

authEmployeesRouter.post(
  "/auth/employees/register",
  authMiddleware,
  roleMiddleware("SUPER_ADMIN"),
  authEmployessController.register.bind(authEmployessController),
);
authEmployeesRouter.post(
  "/auth/employees/login",
  authEmployessController.login.bind(authEmployessController),
);
authEmployeesRouter.post(
  "/auth/employees/logout",
  authEmployessController.logout.bind(authEmployessController),
);

export default authEmployeesRouter;
