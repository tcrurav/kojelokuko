import { Request, Response, NextFunction } from "express";
import { z } from "zod";

export const wrap =
  (fn: (req: Request, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => {
    void fn(req, res).catch(next);
  };

export const resourceId = (req: Request) =>
  z.coerce.number().int().positive().parse(req.params.id);

export const imageId = (req: Request) =>
  z.coerce.number().int().positive().parse(req.params.imageId);

export function sendImage(res: Response, content: Buffer) {
  res
    .set("Cache-Control", "private, no-store")
    .type("image/webp")
    .send(content);
}
