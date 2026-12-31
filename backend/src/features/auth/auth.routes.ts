import { Router } from "express";
import * as controller from "./auth.controller";
import rateLimit from "express-rate-limit";

export const authRoutes = Router();
authRoutes.use("/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 40 }));
authRoutes.post("/auth/register", controller.register);
authRoutes.post("/auth/login", controller.login);
authRoutes.get("/auth/me", controller.me);
