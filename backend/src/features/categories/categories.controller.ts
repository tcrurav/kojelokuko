import { wrap, resourceId } from "../../shared/http";
import { teacherOnly } from "../auth/auth.middleware";
import { importCategory, exportCategory } from "./categories.transfer";
import {
  categorySchema,
  categoryUpdateSchema,
  categoryDeleteSchema,
  deleteCategory,
  createCategory,
  listCategories,
  updateCategory,
} from "./categories.service";

export const importArchive = wrap(async (req, res) => {
  res.status(201).json(await importCategory(res.locals.teacherId, req.body));
});

export const exportArchive = wrap(async (req, res) => {
  const who = await teacherOnly(req);
  res
    .set("Cache-Control", "private, no-store")
    .attachment("category.json")
    .json(await exportCategory(who.id, resourceId(req)));
});

export const list = wrap(async (req, res) => {
  res.json(await listCategories((await teacherOnly(req)).id));
});

export const create = wrap(async (req, res) => {
  const who = await teacherOnly(req);
  res
    .status(201)
    .json(await createCategory(who.id, categorySchema.parse(req.body)));
});

export const remove = wrap(async (req, res) => {
  const who = await teacherOnly(req);
  res.json(
    await deleteCategory(
      who.id,
      resourceId(req),
      categoryDeleteSchema.parse(req.body),
    ),
  );
});

export const update = wrap(async (req, res) => {
  const who = await teacherOnly(req);
  res.json(
    await updateCategory(
      who.id,
      resourceId(req),
      categoryUpdateSchema.parse(req.body),
    ),
  );
});
