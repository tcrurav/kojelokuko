import { z } from "zod";
import { Category } from "./categories.models";
import { db } from "../../db";
import { Question, QuestionImage } from "../questions/questions.models";
import { AppError, requireThat } from "../../domain";
import { encodeImage } from "../../shared/images";
import { categorySchema, saveCategory, visibleTo } from "./categories.service";
import {
  distinctOptions,
  questionFields,
  storedFields,
} from "../questions/questions.service";

const maxQuestions = 1000;
const maxBytes = 32 * 1024 * 1024;
const entry = questionFields
  .extend({ isActive: z.boolean() })
  .refine(distinctOptions);

export const archiveSchema = z
  .object({
    format: z.literal("koje-lo-kuko/category"),
    version: z.literal(1),
    name: categorySchema.shape.name,
    questions: z.array(entry).max(maxQuestions),
  })
  .strict();
const importSchema = z
  .object({
    destination: z.union([
      categorySchema.pick({ name: true }),
      z
        .object({ id: z.number().int().positive(), isPublic: z.boolean() })
        .strict(),
    ]),
    archive: archiveSchema,
  })
  .strict();

export async function exportCategory(teacherId: number, id: number) {
  return db.transaction(async (transaction) => {
    const category = await Category.findOne({
      where: { id, ...visibleTo(teacherId) },
      transaction,
    });
    requireThat(category, "category_not_found", 404);
    const rows = await Question.findAll({
      where: { categoryId: id, deletedAt: null },
      order: [["id", "ASC"]],
      limit: maxQuestions + 1,
      transaction,
    });
    requireThat(rows.length <= maxQuestions, "category_too_large", 413);
    const archive: z.infer<typeof archiveSchema> = {
      format: "koje-lo-kuko/category",
      version: 1,
      name: category.name,
      questions: [],
    };
    let size = Buffer.byteLength(JSON.stringify(archive));
    for (const q of rows) {
      const file = q.imageId
        ? await QuestionImage.findByPk(q.imageId, { transaction })
        : null;
      requireThat(!q.imageId || file, "image_not_found", 404);
      const item = {
        statement: q.statement,
        leftOption: q.leftOption,
        rightOption: q.rightOption,
        correctOption: q.correctOption,
        explanation: q.explanation,
        isActive: q.isActive,
        imageAlt: q.imageAlt,
        image: file
          ? "data:image/webp;base64," + file.content.toString("base64")
          : null,
      };
      size +=
        Buffer.byteLength(JSON.stringify(item)) +
        (archive.questions.length ? 1 : 0);
      requireThat(size <= maxBytes, "category_too_large", 413);
      archive.questions.push(item);
    }
    return archive;
  });
}

export async function importCategory(teacherId: number, body: unknown) {
  const parsed = importSchema.safeParse(body);
  if (!parsed.success) throw new AppError("invalid_archive", 400);
  const { archive, destination } = parsed.data;
  requireThat(
    Buffer.byteLength(JSON.stringify(archive)) <= maxBytes,
    "category_too_large",
    413,
  );
  const questions: (Omit<z.infer<typeof entry>, "image"> & {
    image: Buffer | null;
  })[] = [];
  for (const { image, ...fields } of archive.questions) {
    questions.push({
      ...fields,
      image: image ? await encodeImage(image) : null,
    });
  }
  return db.transaction(async (transaction) => {
    const category =
      "id" in destination
        ? await Category.findOne({
            where: { id: destination.id, teacherId },
            transaction,
            lock: transaction.LOCK.UPDATE,
          })
        : await saveCategory(
            Category.create(
              { name: destination.name, teacherId, isPublic: false },
              { transaction },
            ),
          );
    requireThat(category, "category_not_found", 404);
    if ("id" in destination)
      requireThat(
        category.isPublic === destination.isPublic,
        "category_changed",
        409,
      );
    const rows = [];
    for (const { isActive, ...data } of questions) {
      const fields = await storedFields(
        { ...data, categoryId: category.id },
        transaction,
      );
      rows.push({ ...fields, isActive });
    }
    if (rows.length) await Question.bulkCreate(rows, { transaction });
    return { id: category.id, name: category.name, added: rows.length };
  });
}
