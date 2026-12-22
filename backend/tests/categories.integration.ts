import sharp from "sharp";
import { test } from "node:test";
import assert from "node:assert/strict";
import { adminToken, activateTestTeacher } from "./admin-session";
import type { Category } from "../../frontend/src/question-types";
const base = process.env.TEST_URL || "http://localhost";
function client(token: string) {
  return (path: string, method = "GET", body?: unknown) =>
    fetch(base + "/api" + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify(body),
    });
}
test("Private banks isolate teachers and public access is read-only and revocable", async () => {
  const email = "categories-" + Date.now() + "@example.test",
    password = "Categories-test-123";
  const guest = client("");
  assert.equal(
    (
      await guest("/auth/register", "POST", {
        name: "Category owner",
        email,
        password,
      })
    ).status,
    201,
  );
  await activateTestTeacher(base, email);
  const owner = client(
    (await (await guest("/auth/login", "POST", { email, password })).json())
      .token,
  );
  const reader = client(await adminToken(base));
  const name = "Private topics " + Date.now();
  const category = (await (
    await owner("/categories", "POST", { name })
  ).json()) as Category;
  assert.equal(category.isPublic, false);
  assert.equal((await owner("/categories", "POST", { name })).status, 409);
  const categoryId = category.id;
  const png = await sharp({
    create: { width: 120, height: 80, channels: 3, background: "red" },
  })
    .png()
    .toBuffer();
  const content = {
    image: "data:image/png;base64," + png.toString("base64"),
    imageAlt: "Red rectangle",
    categoryId,
    statement: "A private statement",
    leftOption: "First",
    rightOption: "Second",
    correctOption: "LEFT",
    explanation: "First is correct",
  };
  const q = await (await owner("/questions", "POST", content)).json();
  const path = "/questions/" + q.id;
  assert.ok(q.imageId);
  const imagePath = path + "/images/" + q.imageId;
  assert.equal((await guest(imagePath)).status, 401);
  assert.equal((await reader(imagePath)).status, 404);
  const image = await owner(imagePath);
  assert.equal(image.headers.get("content-type"), "image/webp");
  assert.equal((await owner(path + "/images/" + (q.imageId + 1))).status, 404);
  const categoryPath = "/categories/" + categoryId;
  const exportPath = categoryPath + "/export";
  assert.equal((await guest(exportPath)).status, 401);
  assert.equal((await reader(exportPath)).status, 404);
  const game = {
    categories: [
      { categoryId, count: 1 },
      { categoryId: 2, count: 2 },
    ],
    questionDurationSeconds: 20,
  };
  const visible = async () =>
    ((await (await reader("/categories")).json()) as Category[]).some(
      (c) => c.id === categoryId,
    );
  assert.equal(await visible(), false);
  assert.equal((await reader(path)).status, 404);
  assert.equal(
    (await reader(categoryPath, "PUT", { isPublic: true })).status,
    404,
  );
  assert.equal((await reader("/games", "POST", game)).status, 409);
  assert.equal(
    (await owner(categoryPath, "PUT", { isPublic: true })).status,
    200,
  );
  assert.equal(await visible(), true);
  const confirmation = { name, total: 1, isPublic: true };
  assert.equal((await guest(categoryPath, "DELETE", confirmation)).status, 401);
  assert.equal(
    (await reader(categoryPath, "DELETE", confirmation)).status,
    404,
  );
  assert.equal(
    (await reader("/categories/1", "DELETE", confirmation)).status,
    404,
  );
  assert.equal((await owner(categoryPath, "DELETE", {})).status, 400);
  const archive = await (await reader(exportPath)).json();
  assert.equal(archive.questions.length, 1);
  const item = archive.questions[0];
  assert.equal(item.statement, content.statement);
  assert.equal(item.correctOption, content.correctOption);
  assert.equal(item.imageAlt, content.imageAlt);
  assert.match(item.image, /^data:image\/webp;base64,/);
  for (const key of ["id", "imageId", "categoryId", "teacherId", "version"])
    assert.ok(!(key in item));
  const destination = { id: categoryId, isPublic: true };
  const transfer = "/categories/import";
  assert.equal(
    (await reader(transfer, "POST", { archive, destination })).status,
    404,
  );
  assert.equal(
    (
      await owner(transfer, "POST", {
        archive,
        destination: { ...destination, isPublic: false },
      })
    ).status,
    409,
  );
  const copy = await reader(transfer, "POST", {
    archive,
    destination: { name: "Imported " + Date.now() },
  });
  assert.equal(copy.status, 201);
  const imported = await copy.json();
  assert.equal(imported.added, 1);
  const target = { id: imported.id, isPublic: false };
  const copyPath = "/categories/" + target.id + "/export";
  const broken = {
    ...archive,
    questions: [item, { ...item, image: "data:image/png;base64,YQ==" }],
  };
  assert.equal(
    (await reader(transfer, "POST", { archive: broken, destination: target }))
      .status,
    400,
  );
  assert.equal((await (await reader(copyPath)).json()).questions.length, 1);
  const extra = {
    ...archive,
    questions: [{ ...item, statement: "Another question", isActive: false }],
  };
  assert.equal(
    (await reader(transfer, "POST", { archive: extra, destination: target }))
      .status,
    201,
  );
  const merged = await (await reader(copyPath)).json();
  assert.equal(merged.questions.length, 2);
  assert.equal(merged.questions[0].statement, content.statement);
  assert.equal(merged.questions[1].statement, "Another question");
  assert.equal(merged.questions[1].isActive, false);
  assert.equal((await owner(copyPath)).status, 404);
  const removePath = "/categories/" + target.id;
  const expected = { name: imported.name, total: 2, isPublic: false };
  for (const stale of [
    { total: 1 },
    { isPublic: true },
    { name: "Outdated" },
  ]) {
    assert.equal(
      (await reader(removePath, "DELETE", { ...expected, ...stale })).status,
      409,
    );
  }
  const bank = await (
    await reader("/questions?categoryId=" + target.id)
  ).json();
  assert.equal(bank.total, 2);
  const summary = bank.categories.find((c: Category) => c.id === target.id);
  assert.equal(summary.count, 1);
  assert.equal(summary.total, 2);
  const results = await Promise.all([
    reader(removePath, "DELETE", expected),
    reader(removePath, "DELETE", expected),
  ]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 404]);
  assert.equal((await reader(copyPath)).status, 404);
  for (const question of bank.items)
    assert.equal((await reader("/questions/" + question.id)).status, 404);
  const replacement = await reader("/categories", "POST", {
    name: expected.name,
  });
  assert.equal(replacement.status, 201);
  assert.equal(
    (
      await reader("/categories/" + (await replacement.json()).id, "DELETE", {
        ...expected,
        total: 0,
      })
    ).status,
    200,
  );
  assert.equal((await reader(imagePath)).status, 200);
  assert.equal((await reader(path)).status, 200);
  assert.equal((await reader("/questions", "POST", content)).status, 404);
  assert.equal(
    (
      await reader(path, "PUT", {
        version: 0,
        question: { ...content, categoryId: 1 },
      })
    ).status,
    404,
  );
  assert.equal(
    (await reader(path + "/activation", "PUT", { version: 0, isActive: false }))
      .status,
    404,
  );
  assert.equal((await reader(path, "DELETE", { version: 0 })).status, 404);
  const gameResponse = await reader("/games", "POST", game);
  assert.equal(gameResponse.status, 201);
  const created = await gameResponse.json();
  assert.equal(created.questionCount, 3);
  const renamed = "Updated topics " + Date.now();
  assert.equal(
    (await reader(categoryPath, "PUT", { name: renamed })).status,
    404,
  );
  assert.equal(
    (await owner("/categories/1", "PUT", { name: renamed })).status,
    404,
  );
  for (const body of [
    { name: "  " },
    { name: "x".repeat(121) },
    { name: renamed, isPublic: false },
    { teacherId: 1 },
    {},
  ]) {
    assert.equal((await owner(categoryPath, "PUT", body)).status, 400);
  }
  assert.equal(
    (await owner("/categories", "POST", { name: "Other topics" })).status,
    201,
  );
  const duplicate = await owner(categoryPath, "PUT", { name: "Other topics" });
  assert.equal(duplicate.status, 409);
  assert.equal((await duplicate.json()).error, "duplicate_category");
  const updated = await owner(categoryPath, "PUT", {
    name: "  " + renamed + "  ",
  });
  assert.equal(updated.status, 200);
  const saved = await updated.json();
  assert.equal(saved.id, categoryId);
  assert.equal(saved.name, renamed);
  assert.equal(saved.isPublic, true);
  assert.equal((await (await reader(path)).json()).category, renamed);
  assert.equal(
    (await reader("/games/" + created.id + "/images/" + q.imageId)).status,
    404,
  );
  assert.equal(
    (await owner(categoryPath, "PUT", { isPublic: false })).status,
    200,
  );
  assert.equal(await visible(), false);
  assert.equal((await reader(path)).status, 404);
  assert.equal((await reader("/games", "POST", game)).status, 409);
  assert.equal((await reader("/games/" + created.id)).status, 200);
  assert.equal((await reader(imagePath)).status, 404);
  const cleared = await owner(path, "PUT", {
    version: 0,
    question: { ...content, image: null },
  });
  assert.equal((await cleared.json()).imageId, null);
  assert.equal((await owner(imagePath)).status, 404);
  assert.equal(
    (await (await reader("/questions?categoryId=" + categoryId)).json()).total,
    0,
  );
  assert.equal(
    (
      await (
        await owner("/questions?search=" + encodeURIComponent(renamed))
      ).json()
    ).total,
    1,
  );
});
