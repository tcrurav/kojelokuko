import { Op, Transaction, UniqueConstraintError } from "sequelize";
import { z } from "zod";
import { db } from "../../db";
import { GameQuestion } from "../games/games.models";
import { QuestionImage, Question } from "../questions/questions.models";
import { Category, CategoryEntity } from "./categories.models";
import { Teacher } from "../auth/auth.models";
import { requireThat, AppError } from "../../domain";

export const categorySchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    isPublic: z.boolean().default(false),
  })
  .strict();

export const categoryDeleteSchema = categorySchema.extend({
  isPublic: z.boolean(),
  total: z.number().int().nonnegative(),
});

export const categoryUpdateSchema = z.union([
  categorySchema.pick({ name: true }),
  z.object({ isPublic: z.boolean() }).strict(),
]);

export const selectionSchema = z
  .array(
    z
      .object({
        categoryId: z.number().int().positive(),
        count: z.number().int().min(1).max(20),
      })
      .strict(),
  )
  .min(1)
  .max(20)
  .refine(
    (items) =>
      new Set(items.map((i) => i.categoryId)).size === items.length &&
      items.reduce((sum, i) => sum + i.count, 0) <= 20,
  );

export const visibleTo = (teacherId: number) => ({
  [Op.or]: [{ teacherId }, { isPublic: true }],
});

export async function createCategory(
  teacherId: number,
  data: z.infer<typeof categorySchema>,
) {
  return saveCategory(Category.create({ ...data, teacherId }));
}

export async function saveCategory(operation: Promise<CategoryEntity>) {
  try {
    return await operation;
  } catch (e) {
    if (e instanceof UniqueConstraintError)
      throw new AppError("duplicate_category", 409);
    throw e;
  }
}

export async function updateCategory(
  teacherId: number,
  id: number,
  change: z.infer<typeof categoryUpdateSchema>,
) {
  return db.transaction(async (transaction) => {
    const category = await lockOwnedCategory(teacherId, id, transaction);
    return saveCategory(category.update(change, { transaction }));
  });
}
async function lockOwnedCategory(
  teacherId: number,
  id: number,
  transaction: Transaction,
) {
  const category = await Category.findOne({
    where: { id, teacherId },
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
  requireThat(category, "category_not_found", 404);
  return category;
}

export async function deleteCategory(
  teacherId: number,
  id: number,
  expected: z.infer<typeof categoryDeleteSchema>,
) {
  return db.transaction(async (transaction) => {
    const category = await lockOwnedCategory(teacherId, id, transaction);
    const rows = await Question.findAll({
      attributes: ["id", "deletedAt", "imageId"],
      where: { categoryId: id },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    const total = rows.filter((q) => !q.deletedAt).length;
    requireThat(
      category.name === expected.name &&
        category.isPublic === expected.isPublic &&
        total === expected.total,
      "category_delete_conflict",
      409,
    );
    const ids = rows.map((q) => q.id);
    if (ids.length) {
      await GameQuestion.update(
        { questionId: null },
        { where: { questionId: ids }, transaction },
      );
      await Question.destroy({ where: { categoryId: id }, transaction });
      const images = rows.flatMap((q) => (q.imageId ? [q.imageId] : []));
      if (images.length) {
        const retained = await GameQuestion.findAll({
          attributes: ["imageId"],
          where: { imageId: images },
          group: ["imageId"],
          transaction,
        });
        const used = new Set(retained.map((q) => q.imageId));
        const unused = images.filter((imageId) => !used.has(imageId));
        if (unused.length)
          await QuestionImage.destroy({ where: { id: unused }, transaction });
      }
    }
    await category.destroy({ transaction });
    return { deleted: total };
  });
}

export async function systemEditor(
  teacherId: number,
  transaction?: Transaction,
) {
  return (
    (await Teacher.findByPk(teacherId, { attributes: ["role"], transaction }))
      ?.role === "admin"
  );
}

export function editable(
  category: CategoryEntity,
  teacherId: number,
  admin: boolean,
) {
  return (
    category.teacherId === teacherId || (category.teacherId === null && admin)
  );
}

export async function listCategories(teacherId: number) {
  const categories = await Category.findAll({
    where: visibleTo(teacherId),
    order: [
      ["name", "ASC"],
      ["id", "ASC"],
    ],
  });
  const counts = await Question.count({
    where: {
      categoryId: categories.map((c) => c.id),
      deletedAt: null,
    },
    group: ["categoryId", "isActive"],
  });
  const active = new Map<number, number>();
  const totals = new Map<number, number>();
  for (const row of counts) {
    const id = Number(row.categoryId);
    totals.set(id, (totals.get(id) ?? 0) + Number(row.count));
    if (Number(row.isActive)) active.set(id, Number(row.count));
  }
  const admin = await systemEditor(teacherId);
  return categories.map((c) => ({
    id: c.id,
    name: c.name,
    isPublic: c.isPublic,
    owned: c.teacherId === teacherId,
    system: c.teacherId === null,
    canEdit: editable(c, teacherId, admin),
    count: active.get(c.id) ?? 0,
    total: totals.get(c.id) ?? 0,
  }));
}
