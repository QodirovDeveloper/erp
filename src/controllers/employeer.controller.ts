import type { NextFunction, Request, Response } from "express";
import { EmployeerService } from "../services/employeer.service.ts";

export class EmployeerController {
  private readonly employeerService = new EmployeerService();
  constructor() {}

  async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const response = await this.employeerService.getAllService(req.query);
      res
        .status(200)
        .json({ status: true, message: "success", data: response });
    } catch (error) {
      next(error);
    }
  }

  async getMe(req: Request, res: Response, next: NextFunction) {
    try {
      const authHeader = req.headers.authorization;
      const bearerToken =
        authHeader && /^Bearer\s+/i.test(authHeader.trim())
          ? authHeader.trim().split(/\s+/)[1]
          : undefined;
      const token = bearerToken || req.cookies["access_token"];
      const response = await this.employeerService.getMeService(token);
      res
        .status(200)
        .json({ status: true, message: "success", data: response });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const response = await this.employeerService.getByIdService(id);
      res
        .status(200)
        .json({ status: true, message: "success", data: response });
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const body = req.body;
      const response = await this.employeerService.updateService(id, body);
      res
        .status(200)
        .json({ status: true, message: "success", data: response });
    } catch (error) {
      next(error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const response = await this.employeerService.deleteService(
        id,
        req.user?.id,
      );
      res
        .status(200)
        .json({ status: true, message: "success", data: response });
    } catch (error) {
      next(error);
    }
  }
}

export default EmployeerController;
