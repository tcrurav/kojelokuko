import { test, expect } from "@playwright/test";

test.use({ locale: "en-GB" });
test("Browser language, validation and explicit preference persist across routes", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.getByRole("link", { name: /I’m a student/ }).click();
  const field = page.getByRole("textbox");
  await field.fill("ABC");
  await page.getByRole("button", { name: "Check code" }).click();
  await expect(field).toHaveJSProperty(
    "validationMessage",
    "Enter at least 6 characters.",
  );
  await page.getByLabel("Language").selectOption("es");
  await expect(field).toHaveValue("ABC");
  await page.getByRole("button", { name: "Comprobar código" }).click();
  await expect(field).toHaveJSProperty(
    "validationMessage",
    "Escribe al menos 6 caracteres.",
  );
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.getByText("EL RETO TE ESPERA")).toBeVisible();
  await page.getByLabel("Idioma").selectOption("en");
  await page.goto("/teacher/login");
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
});
