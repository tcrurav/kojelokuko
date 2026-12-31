import { Router } from "express";
import * as controller from "./administration.controller";

export const administrationRoutes = Router();
administrationRoutes.get("/admin/teachers", controller.list);
administrationRoutes.put("/admin/teachers/:id", controller.update);
administrationRoutes.delete("/admin/teachers/:id", controller.remove);
