import { test } from "node:test";
import assert from "node:assert/strict";
import { Game, Teacher, Player, Team, TeamAnswer, Question } from "../src/db";
test("New and seeded questions are active by default", () => {
  assert.equal(Question.build().isActive, true);
});
test("Games hide rankings by default", () => {
  assert.equal(Game.getAttributes().rankingView.defaultValue, "hidden");
});
test("Sequelize attributes keep separate columns without mutating shared definitions", () => {
  for (const model of [Game, Teacher, Player, Team, TeamAnswer])
    for (const [name, attribute] of Object.entries(model.getAttributes()))
      assert.equal(attribute.field, name, model.name + "." + name);
});
