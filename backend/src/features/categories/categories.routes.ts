import { Router } from "express";
import * as controller from "./categories.controller";
import { teacherBody } from "../auth/auth.middleware";

export const categoriesRoutes = Router();
export const categoriesUploads = Router();
categoriesUploads.post(
  "/categories/import",
  teacherBody("33mb"),
  controller.importArchive,
);
categoriesRoutes.get("/categories/:id/export", controller.exportArchive);
categoriesRoutes.get("/categories", controller.list);
categoriesRoutes.post("/categories", controller.create);
categoriesRoutes.delete("/categories/:id", controller.remove);
categoriesRoutes.put("/categories/:id", controller.update);
