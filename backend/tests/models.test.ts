import { db } from "../src/db";
import { Category } from "../src/features/categories/categories.models";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  Game,
  Player,
  Team,
  TeamAnswer,
  GameQuestion,
  TeamMember,
  PairRequest,
} from "../src/features/games/games.models";
import { Teacher } from "../src/features/auth/auth.models";
import {
  Question,
  QuestionImage,
} from "../src/features/questions/questions.models";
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

test("Feature models share the connection and question category association", () => {
  for (const entity of [
    Teacher,
    Category,
    Question,
    QuestionImage,
    Game,
    Player,
    Team,
    TeamMember,
    GameQuestion,
    TeamAnswer,
    PairRequest,
  ]) {
    assert.equal(db.models[entity.name], entity);
  }
  assert.equal(Question.associations.categoryRecord.target, Category);
  assert.equal(Question.associations.categoryRecord.foreignKey, "categoryId");
});
