import { Router } from "express";
import { allowedBranchManageRoles } from "../config/roles.ts";
import EmployeerController from "../controllers/employeer.controller.ts";
import AuthMiddleware from "../middlewares/auth.middleware.ts";
import { roleMiddleware } from "../middlewares/role.middleware.ts";

const employeerRouter = Router();

const employeerController = new EmployeerController();
const employeeManageRole = roleMiddleware(allowedBranchManageRoles);

employeerRouter.get(
  "/employees",
  AuthMiddleware,
  employeerController.getAll.bind(employeerController),
);
employeerRouter.get(
  "/employees/me",
  employeerController.getMe.bind(employeerController),
);
employeerRouter.get(
  "/employees/:id",
  AuthMiddleware,
  employeerController.getById.bind(employeerController),
);
employeerRouter.put(
  "/employees/:id",
  AuthMiddleware,
  employeeManageRole,
  employeerController.update.bind(employeerController),
);
employeerRouter.patch(
  "/employees/:id",
  AuthMiddleware,
  employeeManageRole,
  employeerController.update.bind(employeerController),
);
employeerRouter.delete(
  "/employees/:id",
  AuthMiddleware,
  employeeManageRole,
  employeerController.delete.bind(employeerController),
);

export default employeerRouter;
