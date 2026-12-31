import { test } from "node:test";
import assert from "node:assert/strict";
import { archiveSchema } from "../src/features/categories/categories.transfer";

test("Both documentation banks can be imported without internal identifiers", async () => {
  for (const file of [
    "202609110001-questions",
    "202609130001-easy-questions",
  ]) {
    const seed = await import("../seeders/" + file + ".cjs");
    await seed.default.up({
      bulkInsert: async (_table: string, rows: Record<string, unknown>[]) => {
        const questions = rows.map(({ categoryId, ...q }) => ({
          ...q,
          isActive: true,
        }));
        const archive = {
          format: "koje-lo-kuko/category",
          version: 1,
          name: "Imported",
          questions,
        };
        assert.equal(archiveSchema.parse(archive).questions.length, 20);
        for (const invalid of [
          { version: 2 },
          { questions: rows },
          {
            questions: [
              { ...questions[0], image: "https://example.test/image" },
            ],
          },
          { questions: [{ ...questions[0], correctOption: "OTHER" }] },
          { teacherId: 1 },
        ]) {
          assert.equal(
            archiveSchema.safeParse({ ...archive, ...invalid }).success,
            false,
          );
        }
      },
    });
  }
});
