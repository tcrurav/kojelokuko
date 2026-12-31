import { test } from "node:test";
import assert from "node:assert/strict";
import { db } from "../src/db";
import { Game, GameQuestion } from "../src/features/games/games.models";
import { Question } from "../src/features/questions/questions.models";
import { createGame } from "../src/features/games/games.service";
import { selectionSchema } from "../src/features/categories/categories.service";

test("Games keep the speed bonus by default", () => {
  assert.equal(Game.build().speedBonusEnabled, true);
});
test("Selections require unique categories, positive integers and at most twenty questions", () => {
  const item = { categoryId: 1, count: 10 };
  for (const value of [
    [],
    [item, item],
    [{ ...item, count: 0 }],
    [{ ...item, count: 1.5 }],
    [item, { categoryId: 2, count: 11 }],
    [{ categoryId: 0, count: 1 }],
  ]) {
    assert.equal(selectionSchema.safeParse(value).success, false);
  }
  assert.equal(
    selectionSchema.safeParse([item, { categoryId: 2, count: 10 }]).success,
    true,
  );
});
test("A game draws exactly the requested number from each category and freezes category names", async (t) => {
  t.mock.method(
    db,
    "transaction",
    async (run: (tx: object) => Promise<unknown>) =>
      run({ LOCK: { SHARE: "SHARE" } }),
  );
  t.mock.method(Question, "findAll", async () =>
    [1, 1, 1, 2, 2].map((categoryId, i) => ({
      id: i + 1,
      categoryId,
      categoryRecord: { name: "Group " + categoryId },
      statement: "Text",
    })),
  );
  t.mock.method(
    Game,
    "create",
    async (data: { questionCount: number; speedBonusEnabled: boolean }) => {
      assert.equal(data.speedBonusEnabled, false);
      assert.equal(data.questionCount, 3);
      return { id: 42 };
    },
  );
  const insert = t.mock.method(
    GameQuestion,
    "bulkCreate",
    async (
      rows: {
        questionId: number;
        questionSnapshot: { category: string };
        position: number;
      }[],
    ) => {
      assert.deepEqual(
        rows.map((r) => r.position),
        [1, 2, 3],
      );
      assert.equal(new Set(rows.map((r) => r.questionId)).size, 3);
      assert.deepEqual(rows.map((r) => r.questionSnapshot.category).sort(), [
        "Group 1",
        "Group 1",
        "Group 2",
      ]);
    },
  );
  await createGame(
    1,
    [
      { categoryId: 1, count: 2 },
      { categoryId: 2, count: 1 },
    ],
    20,
    true,
    false,
  );
  assert.equal(insert.mock.callCount(), 1);
  await assert.rejects(createGame(1, [{ categoryId: 2, count: 3 }], 20), {
    message: "insufficient_questions",
  });
  assert.equal(insert.mock.callCount(), 1);
});
test("The second seeder provides twenty questions in the first system category", async () => {
  const seed = await import(
    "../seeders/202609130001-easy-questions.cjs" as string
  );
  await seed.default.up({
    bulkInsert: async (
      table: string,
      rows: { categoryId: number; explanation: string }[],
    ) => {
      assert.equal(table, "Question");
      assert.equal(rows.length, 20);
      assert.ok(
        rows.every((r) => r.categoryId === 1 && r.explanation.length > 10),
      );
    },
  });
});
