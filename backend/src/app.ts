import express, { Request, Response, NextFunction } from "express";
import helmet from "helmet";
import { errorPayload } from "./shared/errors";
import { healthRoutes } from "./features/health/health.routes";
import { authRoutes } from "./features/auth/auth.routes";
import { administrationRoutes } from "./features/administration/administration.routes";
import {
  categoriesRoutes,
  categoriesUploads,
} from "./features/categories/categories.routes";
import {
  questionsRoutes,
  questionsUploads,
} from "./features/questions/questions.routes";
import { gamesRoutes } from "./features/games/games.routes";

export const app = express();
app.set("trust proxy", process.env.NODE_ENV === "production" ? 1 : false);
app.use(helmet());

app.use("/api", categoriesUploads);
app.use("/api", questionsUploads);
app.use(express.json({ limit: "16kb" }));
app.use("/api", healthRoutes);
app.use("/api", authRoutes);
app.use("/api", administrationRoutes);
app.use("/api", categoriesRoutes);
app.use("/api", questionsRoutes);
app.use("/api", gamesRoutes);
app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const result = errorPayload(error);
  res.status(result.status).json({ error: result.error });
});
