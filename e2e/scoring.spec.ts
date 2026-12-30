import { test, expect } from "@playwright/test";

test("Teachers can disable speed scoring without changing the deadline", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem("teacherToken", "test"));
  await page.route("**/api/auth/me", (route) =>
    route.fulfill({ json: { role: "teacher" } }),
  );
  await page.route("**/api/categories", (route) =>
    route.fulfill({ json: [{ id: 1, name: "SQL", count: 5, system: true }] }),
  );
  await page.route("**/api/games", (route) =>
    route.fulfill({
      json: route.request().method() === "POST" ? { id: 1 } : [],
    }),
  );
  await page.goto("/teacher");
  await page.getByRole("spinbutton").fill("1");
  const mode = page.getByLabel("Puntuación por acierto");
  await expect(mode).toHaveValue("true");
  await mode.selectOption({ label: "Sin bonus de tiempo" });
  const submitted = page.waitForRequest(
    (req) => req.method() === "POST" && req.url().endsWith("/api/games"),
  );
  await page.getByRole("button", { name: "Crear partida" }).click();
  expect((await submitted).postDataJSON()).toMatchObject({
    speedBonusEnabled: false,
    questionDurationSeconds: 20,
  });
});
