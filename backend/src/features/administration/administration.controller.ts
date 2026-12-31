import { wrap, resourceId } from "../../shared/http";
import { teacherOnly } from "../auth/auth.middleware";
import { z } from "zod";
import {
  requireAdministrator,
  listTeachers,
  changeTeacher,
} from "./administration.service";

export const list = wrap(async (req, res) => {
  const who = await teacherOnly(req);
  const query = z
    .object({
      search: z.string().trim().max(120).default(""),
      page: z.coerce.number().int().min(1).max(100000).default(1),
    })
    .parse(req.query);
  res.json(await listTeachers(who.id, query.search, query.page));
});

export const update = wrap(async (req, res) => {
  const who = await teacherOnly(req);
  await requireAdministrator(who.id);
  const data = z.object({ isActive: z.boolean() }).strict().parse(req.body);
  await changeTeacher(who.id, resourceId(req), data.isActive);
  res.json({ ok: true });
});

export const remove = wrap(async (req, res) => {
  const who = await teacherOnly(req);
  await changeTeacher(who.id, resourceId(req), null);
  res.json({ ok: true });
});
