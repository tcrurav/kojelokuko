import express, { Request, Response, NextFunction } from "express";
import { authenticate } from "./auth.service";
import { requireThat } from "../../domain";

export const identity = (req: Request) =>
  authenticate(
    (req.headers.authorization || "").replace(/^Bearer /, ""),
    String(req.headers["x-session-kind"] || "teacher"),
  );

export const teacherOnly = async (req: Request) => {
  const who = await identity(req);
  requireThat(who.kind === "teacher", "forbidden", 403);
  return who;
};

export function teacherBody(limit: string) {
  const parse = express.json({ limit });
  return (req: Request, res: Response, next: NextFunction) => {
    teacherOnly(req)
      .then((who) => {
        res.locals.teacherId = who.id;
        parse(req, res, next);
      })
      .catch(next);
  };
}
