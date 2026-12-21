import { Router } from "express";
import { currentUser, requireAuth } from "../middleware/auth.js";
import { loginSchema, parse, registerSchema } from "../validation.js";

export function authRoutes(auth) {
  const router = Router();

  router.post("/register", async (req, res) => {
    const result = await auth.register(parse(registerSchema, req.body));
    res.status(201).json(result);
  });

  router.post("/login", async (req, res) => {
    const result = await auth.login(parse(loginSchema, req.body));
    res.json(result);
  });

  router.get("/me", requireAuth(auth), (req, res) => {
    res.json({ user: currentUser(req) });
  });

  return router;
}
