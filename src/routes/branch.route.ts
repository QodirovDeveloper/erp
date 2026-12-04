import { Router } from "express";
import { allowedBranchManageRoles } from "../config/roles.ts";
import branchController from "../controllers/branch.controller.ts";
import AuthMiddleware from "../middlewares/auth.middleware.ts";
import { roleMiddleware } from "../middlewares/role.middleware.ts";

const branchRouter = Router();

const branchManageRoleMiddleware = roleMiddleware(allowedBranchManageRoles);

branchRouter.post(
  "/branches",
  AuthMiddleware,
  branchManageRoleMiddleware,
  branchController.create,
);

branchRouter.get("/branches", AuthMiddleware, branchController.getAll);

branchRouter.get("/branches/:id", AuthMiddleware, branchController.getById);

branchRouter.put(
  "/branches/:id",
  AuthMiddleware,
  branchManageRoleMiddleware,
  branchController.update,
);

branchRouter.patch(
  "/branches/:id",
  AuthMiddleware,
  branchManageRoleMiddleware,
  branchController.update,
);

branchRouter.delete(
  "/branches/:id",
  AuthMiddleware,
  branchManageRoleMiddleware,
  branchController.delete,
);

export default branchRouter;
