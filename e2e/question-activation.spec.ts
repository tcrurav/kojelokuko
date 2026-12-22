import { test, expect } from "@playwright/test";
import { activateTestTeacher } from "../backend/tests/admin-session";
import type { BankQuestion } from "../frontend/src/question-types";

test("A teacher deactivates and reactivates a private question", async ({
  page,
  request,
  baseURL,
}) => {
  const base = baseURL!;
  const email = `question-browser-${Date.now()}@example.test`;
  const password = "Question-test-12345";
  expect(
    (
      await request.post("/api/auth/register", {
        data: { email, password, name: "Question editor" },
      })
    ).status(),
  ).toBe(201);
  await activateTestTeacher(base, email);
  const { token } = await (
    await request.post("/api/auth/login", { data: { email, password } })
  ).json();
  const headers = { Authorization: "Bearer " + token };
  const { id: categoryId } = await (
    await request.post("/api/categories", {
      headers,
      data: { name: "UI test" },
    })
  ).json();
  const response = await request.post("/api/questions", {
    headers,
    data: {
      statement: `Toggle test question ${Date.now()}`,
      leftOption: "First option",
      rightOption: "Second option",
      correctOption: "LEFT",
      explanation: "Test explanation",
      categoryId,
    },
  });
  expect(response.status()).toBe(201);
  const q = (await response.json()) as BankQuestion;
  try {
    await page.goto("/teacher/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Contraseña").fill(password);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await page.getByRole("link", { name: /Gestionar preguntas/ }).click();
    await page.getByLabel("Nueva categoría privada").fill("Browser topics");
    await page.getByRole("button", { name: "Crear categoría" }).click();
    const row = page
      .locator(".category-row")
      .filter({ hasText: "Browser topics" });
    await row.getByRole("button", { name: "Publicar" }).click();
    await row.getByRole("button", { name: "Hacer privada" }).click();
    await expect(row.getByRole("button", { name: "Publicar" })).toBeVisible();
    await row.getByRole("button", { name: "Cambiar nombre" }).click();
    const rename = page.getByLabel("Nuevo nombre de la categoría");
    await expect(rename).toHaveValue("Browser topics");
    await rename.fill("Cancelled");
    await page.getByRole("button", { name: "Cancelar" }).click();
    await row.getByRole("button", { name: "Cambiar nombre" }).click();
    await rename.fill("  ");
    await expect(
      page.getByRole("button", { name: "Guardar nombre" }),
    ).toBeDisabled();
    await rename.fill("Updated topics");
    await rename.press("Enter");
    await expect(
      page.locator(".category-row").filter({ hasText: "Updated topics" }),
    ).toBeVisible();
    await page.reload();
    await page.getByRole("button", { name: /Nueva pregunta/ }).click();
    await page
      .getByLabel("Enunciado", { exact: true })
      .fill("A question from the browser");
    const logo = "frontend/src/assets/images/Logo_Kojelo_Kuko_web.webp";
    await page.getByLabel(/Imagen del enunciado/).setInputFiles(logo);
    await expect(page.getByAltText("Vista previa del enunciado")).toBeVisible();
    await page.getByRole("button", { name: "Quitar imagen" }).click();
    await page.getByLabel(/Imagen del enunciado/).setInputFiles(logo);
    await page
      .getByLabel("Sustituir imagen")
      .setInputFiles("frontend/src/assets/images/Logo_Kojelo_Kuko.png");
    await page.getByLabel("Texto alternativo").fill("Classroom logo");
    await page.getByLabel(/Respuesta BLANCO/).fill("First answer");
    await page.getByLabel(/Respuesta NEGRO/).fill("Second answer");
    await page
      .getByLabel("Explicación pedagógica")
      .fill("The first answer is correct");
    await page
      .getByRole("combobox", { name: "Categoría", exact: true })
      .selectOption({ label: "Updated topics · Privada" });
    await page.getByRole("button", { name: "Crear pregunta" }).click();
    await expect(
      page.getByRole("heading", { name: "A question from the browser" }),
    ).toBeVisible();
    await expect(
      page.locator(".bank-question").getByAltText("Classroom logo"),
    ).toBeVisible();
    await page.getByLabel("Buscar por enunciado o categoría").fill(q.statement);
    await expect(page.locator(".bank-question")).toHaveCount(1);
    const toggle = page.getByRole("switch", {
      name: `Pregunta activa: ${q.statement}`,
      exact: true,
    });
    await expect(toggle).toBeChecked();
    await toggle.click();
    await expect(toggle).not.toBeChecked();
    await expect(page.getByRole("status")).toContainText(
      "Pregunta desactivada",
    );
    await page.reload();
    await page.getByLabel("Buscar por enunciado o categoría").fill(q.statement);
    await expect(toggle).not.toBeChecked();
    await expect(page.locator(".bank-question")).toHaveCount(1);
    await page.screenshot({
      path: "test-results/question-activation.png",
      fullPage: true,
    });
    await toggle.click();
    await expect(toggle).toBeChecked();
    await page
      .getByRole("combobox", { name: "Categoría para exportar" })
      .selectOption({ label: "Updated topics · Privada" });
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Exportar categoría" }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe("Updated topics.json");
    const chooser = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Importar categoría" }).click();
    await (await chooser).setFiles(await file.path());
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: "Confirmar importación" }),
    ).toBeDisabled();
    await dialog
      .getByRole("combobox", { name: "Categoría de destino" })
      .selectOption({ label: "UI test · Privada" });
    await dialog.getByRole("button", { name: "Confirmar importación" }).click();
    await expect(
      page.getByText("Preguntas añadidas a «UI test»: 1."),
    ).toBeVisible();
    await expect(page.locator(".bank-question")).toHaveCount(2);
    await expect(toggle).toBeChecked();
    await expect(page.getByAltText("Classroom logo")).toBeVisible();
    const remove = page.getByRole("button", {
      name: "Eliminar categoría UI test",
    });
    await remove.click();
    await expect(dialog).toContainText("Total: 2");
    await dialog.getByRole("button", { name: "Cancelar" }).click();
    await expect(page.locator(".bank-question")).toHaveCount(2);
    await remove.click();
    await dialog.getByRole("button", { name: "Confirmar eliminación" }).click();
    await expect(dialog).not.toBeVisible();
    await expect(remove).toHaveCount(0);
    await expect(
      page.getByRole("combobox", { name: "Filtrar por categoría" }),
    ).toHaveValue("");
    await page.reload();
    await expect(
      page.getByRole("button", { name: "Eliminar categoría Updated topics" }),
    ).toBeVisible();
    await expect(remove).toHaveCount(0);
    await expect(toggle).toHaveCount(0);
  } finally {
    const current = await request.get(`/api/questions/${q.id}`, { headers });
    if (current.ok())
      await request.delete(`/api/questions/${q.id}`, {
        headers,
        data: { version: (await current.json()).version },
      });
  }
});
