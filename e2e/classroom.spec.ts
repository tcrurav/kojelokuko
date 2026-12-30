import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";
import { activateTestTeacher } from "../backend/tests/admin-session";
test("A teacher and two players complete a round using the keyboard and mobile button", async ({
  browser,
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Soy profesor" }),
  ).toBeVisible();
  await page.screenshot({ path: "test-results/home.png", fullPage: true });
  await page.getByRole("link", { name: /Soy profesor/ }).click();
  await page.getByRole("link", { name: /Crear una cuenta/ }).click();
  await page.getByLabel("Nombre", { exact: true }).fill("Test teacher");
  const email = `browser-${Date.now()}@example.test`;
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Contraseña").fill("Browser-test-12345");
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(
    page.getByRole("heading", { name: "Cuenta creada" }),
  ).toBeVisible();
  await activateTestTeacher(new URL(page.url()).origin, email);
  await page.getByRole("link", { name: "Volver al acceso" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Contraseña").fill("Browser-test-12345");
  const login = page.waitForResponse((r) =>
    r.url().endsWith("/api/auth/login"),
  );
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  const headers = {
    Authorization: "Bearer " + (await (await login).json()).token,
  };
  const image =
    "data:image/webp;base64," +
    readFileSync(
      "frontend/src/assets/images/Logo_Kojelo_Kuko_web.webp",
    ).toString("base64");
  const categories: { id: number; name: string }[] = [];
  for (const name of ["Round A", "Round B"]) {
    const category = await page.request.post("/api/categories", {
      headers,
      data: { name },
    });
    const source = await category.json();
    categories.push(source);
    const question = await page.request.post("/api/questions", {
      headers,
      data: {
        categoryId: source.id,
        statement: "Which option matches the image?",
        leftOption: "First",
        rightOption: "Second",
        correctOption: "LEFT",
        explanation: "First option",
        image,
        imageAlt: "Game logo",
      },
    });
    expect(question.status()).toBe(201);
  }
  await page.reload();
  await page.getByRole("spinbutton", { name: /Round A/ }).fill("1");
  await page.getByRole("spinbutton", { name: /Round B/ }).fill("1");
  await page.getByLabel("Segundos por pregunta").selectOption("30");
  await page.getByRole("button", { name: "Crear partida" }).click();
  const code = await page.locator(".game-code").innerText();
  for (const { id, name } of categories) {
    const response = await page.request.delete("/api/categories/" + id, {
      headers,
      data: { name, total: 1, isPublic: false },
    });
    expect(response.ok()).toBeTruthy();
  }
  await page.goto(page.url() + "?polling");
  await expect(page.getByRole("status")).toContainText("polling");
  const ctxA = await browser.newContext({ locale: "es-ES" });
  const ctxB = await browser.newContext({
    locale: "es-ES",
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const a = await ctxA.newPage();
  const b = await ctxB.newPage();
  try {
    for (const [client, name] of [
      [a, "Ada"],
      [b, "Beto"],
    ] as const) {
      client.on("pageerror", (e) => errors.push(e.message));
      await client.goto(new URL("/join", page.url()).href);
      await client.getByLabel("Código de 6 caracteres").fill(code);
      await client.getByRole("button", { name: "Comprobar código" }).click();
      await client.getByLabel("Tu nombre").fill(name);
      await client.getByRole("button", { name: "¡Dentro!" }).click();
      await expect(
        client.getByRole("heading", {
          name: "Busca a la persona sentada a tu lado",
        }),
      ).toBeVisible();
    }
    await a.getByRole("button", { name: "Está a mi derecha" }).click();
    await expect(b.getByText(/Tú serás/)).toContainText("NEGRO / DERECHA");
    await b.getByRole("button", { name: "Aceptar pareja" }).click();
    await a.getByLabel("Nombre del equipo").fill("Browser Team");
    await a.getByRole("button", { name: "Guardar nombre" }).click();
    await expect(
      b.getByRole("heading", { name: /Equipo preparado! Browser Team/ }),
    ).toBeVisible();
    await b.screenshot({
      path: "test-results/mobile-lobby.png",
      fullPage: true,
    });
    await page.getByRole("button", { name: "Iniciar competición" }).click();
    await page
      .getByRole("button", { name: "Empezar primera pregunta" })
      .click();
    await expect(
      a.getByRole("button", { name: "RESPONDER COMO BLANCO" }),
    ).toBeEnabled();
    await expect(
      b.getByRole("button", { name: "RESPONDER COMO NEGRO" }),
    ).toBeEnabled();
    for (const client of [page, a, b])
      await expect(client.getByAltText("Game logo")).toBeVisible();
    await b.screenshot({
      path: "test-results/mobile-question.png",
      fullPage: true,
    });
    await a.locator("body").click({ position: { x: 5, y: 5 } });
    await a.keyboard.press("Enter");
    await expect(
      page.getByRole("heading", { name: "La solución" }),
    ).toBeVisible();
    await expect(a.locator(".feedback")).toBeVisible();
    await b.reload();
    await expect(b.getByAltText("Game logo")).toBeVisible();
    await expect(b.locator(".role")).toContainText("NEGRO / DERECHA");
    await expect(b.locator(".feedback")).toContainText("Respondió");
    await expect(page.getByRole("switch")).not.toBeChecked();
    await expect(page.locator(".rankings")).toHaveCount(0);
    await page.getByRole("switch", { name: /Ranking por equipos/ }).click();
    await expect(a.locator(".rankings")).toBeVisible();
    await page.getByRole("button", { name: "Siguiente pregunta" }).click();
    await b.getByRole("button", { name: "RESPONDER COMO NEGRO" }).click();
    await expect(b.locator(".feedback")).toContainText("Beto");
    await expect(page.locator(".rankings")).toBeVisible();
    await page.getByRole("switch", { name: /Ranking por equipos/ }).click();
    await expect(a.locator(".rankings")).toHaveCount(0);
    await expect(page.locator(".podium-confetti")).toHaveCount(0);
    await b.emulateMedia({ reducedMotion: "reduce" });
    await page.getByRole("button", { name: "Mostrar podio final" }).click();
    await expect(page.locator(".podium-confetti")).toBeVisible();
    const piece = page.locator(".podium-confetti i").first();
    const transform = () =>
      piece.evaluate((el) => getComputedStyle(el).transform);
    const initial = await transform();
    await expect.poll(transform).not.toBe(initial);
    await expect(a.locator(".podium-confetti")).toBeVisible();
    await expect(b.locator(".podium")).toBeVisible();
    await expect(b.locator(".podium-confetti")).toBeHidden();
    await b.getByRole("button", { name: "Activar confeti" }).click();
    await expect(b.locator(".podium-confetti")).toBeVisible();
    await page.getByRole("button", { name: "Detener confeti" }).click();
    await expect(page.locator(".podium-confetti")).toBeHidden();
    await expect(
      page.getByRole("heading", { name: "¡Un aplauso para el aula!" }),
    ).toBeVisible();
    await page.screenshot({ path: "test-results/final.png", fullPage: true });
    await expect(
      page.getByRole("heading", { name: "Contribución individual" }),
    ).toHaveCount(0);
    assertNoErrors();
  } finally {
    await ctxA.close();
    await ctxB.close();
  }
  function assertNoErrors() {
    expect(errors).toEqual([]);
  }
});
