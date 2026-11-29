import type { IAuthUser } from "./employees.type.ts";

declare global {
  namespace Express {
    interface Request {
      user?: IAuthUser;
    }
  }
}

export {};
