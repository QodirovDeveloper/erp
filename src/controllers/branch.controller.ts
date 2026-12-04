import type { NextFunction, Request, Response } from "express";
import { BranchService, parseBranchId } from "../services/branch.service.ts";

export class BranchController {
  private readonly branchService: BranchService;

  constructor(branchService = new BranchService()) {
    this.branchService = branchService;
  }

  create = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const branch = await this.branchService.create(req.body);
      res.status(201).json({
        status: true,
        message: "Filial muvaffaqiyatli yaratildi",
        data: branch,
      });
    } catch (error) {
      next(error);
    }
  };

  getAll = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { branches, meta } = await this.branchService.getAll(req.query);
      res.status(200).json({
        status: true,
        message: "success",
        data: branches,
        meta,
      });
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = parseBranchId(req.params["id"]);
      const branch = await this.branchService.getById(id);
      res.status(200).json({
        status: true,
        message: "success",
        data: branch,
      });
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = parseBranchId(req.params["id"]);
      const branch = await this.branchService.update(id, req.body);
      res.status(200).json({
        status: true,
        message: "Filial muvaffaqiyatli yangilandi",
        data: branch,
      });
    } catch (error) {
      next(error);
    }
  };

  delete = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = parseBranchId(req.params["id"]);
      const deleted = await this.branchService.delete(id);
      res.status(200).json({
        status: true,
        message: "Filial muvaffaqiyatli o'chirildi",
        data: {
          id: deleted.id,
          deletedAt: deleted.deletedAt,
        },
      });
    } catch (error) {
      next(error);
    }
  };
}

export default new BranchController();
