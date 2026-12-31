import { Router } from "express";
import * as controller from "./games.controller";
import rateLimit from "express-rate-limit";

export const gamesRoutes = Router();
gamesRoutes.use("/join", rateLimit({ windowMs: 60_000, limit: 100 }));
gamesRoutes.get("/games/:id/images/:imageId", controller.image);
gamesRoutes.get("/games", controller.list);
gamesRoutes.post("/games", controller.create);
gamesRoutes.get("/join/:code", controller.lookup);
gamesRoutes.post("/join", controller.joinGame);
gamesRoutes.get("/games/:id", controller.get);
