import { test } from "node:test";
import assert from "node:assert/strict";
import { questionSchema } from "../src/features/questions/questions.service";

test("Options distinguish case but ignore surrounding whitespace", () => {
  const question = {
    statement: "Which is a Python boolean literal?",
    leftOption: "True",
    rightOption: "true",
    correctOption: "LEFT",
    explanation: "Python capitalizes True.",
    categoryId: 1,
  };
  assert.ok(questionSchema.safeParse(question).success);
  for (const rightOption of ["True", " True "]) {
    assert.equal(questionSchema.safeParse({ ...question, rightOption }).success, false);
  }
});
