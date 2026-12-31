import { Router } from "express";
import * as controller from "./questions.controller";
import { teacherBody } from "../auth/auth.middleware";

export const questionsRoutes = Router();
export const questionsUploads = Router();
questionsRoutes.get("/questions", controller.list);
questionsRoutes.get("/questions/:id", controller.get);
questionsRoutes.get("/questions/:id/images/:imageId", controller.image);
questionsUploads.post("/questions", teacherBody("7mb"), controller.create);
questionsRoutes.put("/questions/:id/activation", controller.activate);
questionsUploads.put("/questions/:id", teacherBody("7mb"), controller.update);
questionsRoutes.delete("/questions/:id", controller.remove);
