import { Op, Transaction, UniqueConstraintError } from "sequelize";
import { z } from "zod";
import { imageInput } from "./images";
import {
  db,
  GameQuestion,
  QuestionImage,
  Question,
  Category,
  Teacher,
  Entity,
  CategoryEntity,
} from "./db";
import { requireThat, AppError } from "./domain";

export const questionFields = z
  .object({
    image: imageInput.nullable().optional(),
    imageAlt: z.string().trim().max(240).nullable().optional(),
    statement: z.string().trim().min(5).max(2000),
    leftOption: z.string().trim().min(1).max(120),
    rightOption: z.string().trim().min(1).max(120),
    correctOption: z.enum(["LEFT", "RIGHT"]),
    explanation: z.string().trim().min(5).max(4000),
  })
  .strict();
export const distinctOptions = (q: z.infer<typeof questionFields>) =>
  q.leftOption.toLocaleLowerCase() !== q.rightOption.toLocaleLowerCase();
export const questionSchema = questionFields
  .extend({ categoryId: z.number().int().positive() })
  .refine(distinctOptions, {
    message: "Options must differ",
    path: ["rightOption"],
  });
export const questionUpdateSchema = z
  .object({ version: z.number().int().nonnegative(), question: questionSchema })
  .strict();
export const questionVersionSchema = z
  .object({ version: z.number().int().nonnegative() })
  .strict();
export const questionActivationSchema = z
  .object({
    version: z.number().int().nonnegative(),
    isActive: z.boolean(),
  })
  .strict();
export const questionQuerySchema = z
  .object({
    categoryId: z.coerce.number().int().positive().optional(),
    search: z.string().trim().max(120).default(""),
    page: z.coerce.number().int().min(1).max(100000).default(1),
  })
  .strict();

type Input = Omit<z.infer<typeof questionSchema>, "image"> & {
  image?: Buffer | null;
};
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
async function systemEditor(teacherId: number, transaction?: Transaction) {
  return (
    (await Teacher.findByPk(teacherId, { attributes: ["role"], transaction }))
      ?.role === "admin"
  );
}
function editable(category: CategoryEntity, teacherId: number, admin: boolean) {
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
function bankQuestion(q: Entity) {
  const { categoryRecord, ...fields } = q.get({ plain: true });
  return { ...fields, category: categoryRecord!.name };
}
export async function listQuestions(
  teacherId: number,
  { search, page, categoryId }: z.infer<typeof questionQuerySchema>,
) {
  const categories = await listCategories(teacherId);
  const result = await Question.findAndCountAll({
    where: {
      deletedAt: null,
      ...(categoryId ? { categoryId } : {}),
      ...(search
        ? {
            [Op.or]: [
              { statement: { [Op.like]: "%" + search + "%" } },
              { "$categoryRecord.name$": { [Op.like]: "%" + search + "%" } },
            ],
          }
        : {}),
    },
    include: [
      {
        association: "categoryRecord",
        where: visibleTo(teacherId),
        required: true,
      },
    ],
    order: [["id", "DESC"]],
    limit: 12,
    offset: (page - 1) * 12,
  });
  return {
    items: result.rows.map(bankQuestion),
    total: result.count,
    activeTotal: categories.reduce((n, c) => n + c.count, 0),
    categories,
    page,
    pageSize: 12,
  };
}
export async function getQuestion(teacherId: number, id: number) {
  const q = await Question.findOne({
    where: { id, deletedAt: null },
    include: [
      {
        association: "categoryRecord",
        where: visibleTo(teacherId),
        required: true,
      },
    ],
  });
  requireThat(q, "question_not_found", 404);
  return bankQuestion(q);
}
async function writableCategory(
  teacherId: number,
  id: number,
  transaction: Transaction,
  error = "category_not_found",
) {
  const c = await Category.findByPk(id, {
    transaction,
    lock: transaction.LOCK.SHARE,
  });
  requireThat(
    c &&
      editable(
        c,
        teacherId,
        c.teacherId === null && (await systemEditor(teacherId, transaction)),
      ),
    error,
    404,
  );
  return c;
}
export async function storedFields(
  data: Input,
  transaction: Transaction,
  previous?: Entity,
) {
  const { image, imageAlt, ...fields } = data;
  let imageId = previous?.imageId ?? null;
  if (image !== undefined)
    imageId = image
      ? (await QuestionImage.create({ content: image }, { transaction })).id
      : null;
  return {
    ...fields,
    imageId,
    imageAlt: imageId
      ? imageAlt === undefined
        ? (previous?.imageAlt ?? null)
        : imageAlt || null
      : null,
  };
}
export async function createQuestion(teacherId: number, data: Input) {
  return db.transaction(async (transaction) => {
    const c = await writableCategory(teacherId, data.categoryId, transaction);
    const q = await Question.create(await storedFields(data, transaction), {
      transaction,
    });
    return { ...q.get({ plain: true }), category: c.name };
  });
}
export async function changeQuestion(
  teacherId: number,
  id: number,
  version: number,
  change: Input | { isActive: boolean } | { deletedAt: Date },
) {
  return db.transaction(async (transaction) => {
    const q = await Question.findOne({
      where: { id, deletedAt: null },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    requireThat(q, "question_not_found", 404);
    const current = await writableCategory(
      teacherId,
      q.categoryId,
      transaction,
      "question_not_found",
    );
    requireThat(q.version === version, "question_conflict", 409);
    const target =
      "categoryId" in change && change.categoryId !== current.id
        ? await writableCategory(teacherId, change.categoryId, transaction)
        : current;
    const previous = q.imageId;
    const fields =
      "categoryId" in change
        ? await storedFields(change, transaction, q)
        : "deletedAt" in change
          ? { ...change, imageId: null, imageAlt: null }
          : change;
    await q.update({ ...fields, version: version + 1 }, { transaction });
    if (
      previous &&
      previous !== q.imageId &&
      !(await GameQuestion.count({ where: { imageId: previous }, transaction }))
    ) {
      await QuestionImage.destroy({ where: { id: previous }, transaction });
    }
    return { ...q.get({ plain: true }), category: target.name };
  });
}
