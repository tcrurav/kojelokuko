import { wrap } from "../../shared/http";
import { z } from "zod";
import { teacherOnly } from "./auth.middleware";
import { registerTeacher, loginTeacher, teacherProfile } from "./auth.service";

const credentials = z.object({
  email: z
    .string()
    .email()
    .max(120)
    .transform((s) => s.toLowerCase()),
  password: z
    .string()
    .min(10)
    .max(72)
    .refine((s) => Buffer.byteLength(s) <= 72),
});

export const register = wrap(async (req, res) => {
  const data = credentials
    .extend({ name: z.string().trim().min(1).max(60) })
    .strict()
    .parse(req.body);
  res.status(201).json(await registerTeacher(data));
});

export const login = wrap(async (req, res) => {
  res.json(await loginTeacher(credentials.parse(req.body)));
});

export const me = wrap(async (req, res) => {
  res.json(await teacherProfile((await teacherOnly(req)).id));
});
