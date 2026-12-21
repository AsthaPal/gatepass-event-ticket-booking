import { ForbiddenError, UnauthorizedError } from "../errors.js";

/** Requires `Authorization: Bearer <token>` and attaches the user to `req.user`. */
export const requireAuth = (auth) => (req, _res, next) => {
  const header = req.headers.authorization ?? "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) throw new UnauthorizedError();
  req.user = auth.authenticate(token);
  next();
};

/** Must run after requireAuth. */
export const requireAdmin = (req, _res, next) => {
  if (req.user?.role !== "admin") throw new ForbiddenError("Only admins can do that");
  next();
};

/** The signed-in user; only call inside routes guarded by requireAuth. */
export const currentUser = (req) => {
  if (!req.user) throw new UnauthorizedError();
  return req.user;
};
