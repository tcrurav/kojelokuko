import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { app } from "../src/app";
import {db} from "../src/db";

test("Feature routers preserve API paths, authentication and JSON limits", async (t) => {
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "test-only-secret-with-more-than-32-characters";
  const server = app.listen(0, "127.0.0.1");
  t.after(() => {
    server.close();
    if (previous === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous;
  });
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const base = `http://127.0.0.1:${address.port}/api`;
  t.mock.method(db, "authenticate", async () => {});
  const health = await fetch(base + "/health");
  assert.deepEqual(await health.json(), { status: "ok", database: "ok" });
  for (const path of [
    "/auth/me",
    "/admin/teachers",
    "/categories",
    "/questions",
    "/games",
  ]) {
    const response = await fetch(base + path);
    assert.equal(response.status, 401, path);
    assert.deepEqual(await response.json(), { error: "unauthorized" });
  }
  for (const [method, path, status] of [
    ["POST", "/categories/import", 401],
    ["POST", "/questions", 401],
    ["PUT", "/questions/1", 401],
    ["POST", "/join", 413],
  ] as const) {
    const response = await fetch(base + path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: "x".repeat(17000) }),
    });
    assert.equal(response.status, status, path);
  }
});
