import { Router } from "express";
import EmployeerController from "../controllers/employeer.controller.ts";

const employeerRouter = Router();

const employeerController = new EmployeerController();

employeerRouter.get(
  "/employees",
  employeerController.getAll.bind(employeerController),
);
employeerRouter.get(
  "/employees/me",
  employeerController.getMe.bind(employeerController),
);
employeerRouter.get(
  "/employees/:id",
  employeerController.getById.bind(employeerController),
);
employeerRouter.put(
  "/employees/:id",
  employeerController.update.bind(employeerController),
);
employeerRouter.delete(
  "/employees/:id",
  employeerController.delete.bind(employeerController),
);

export default employeerRouter;
