import type { NextFunction, Request, Response } from "express";
import type { User } from "../domain.js";
import { ForbiddenError, UnauthorizedError } from "../errors.js";
import type { AuthService } from "../services/authService.js";

declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

/** Requires `Authorization: Bearer <token>` and attaches the user to `req.user`. */
export const requireAuth =
  (auth: AuthService) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const header = req.headers.authorization ?? "";
    const [scheme, token] = header.split(" ");
    if (scheme !== "Bearer" || !token) throw new UnauthorizedError();
    req.user = auth.authenticate(token);
    next();
  };

/** Must run after requireAuth. */
export const requireAdmin = (req: Request, _res: Response, next: NextFunction): void => {
  if (req.user?.role !== "admin") throw new ForbiddenError("Only admins can do that");
  next();
};

/** The signed-in user; only call inside routes guarded by requireAuth. */
export const currentUser = (req: Request): User => {
  if (!req.user) throw new UnauthorizedError();
  return req.user;
};
