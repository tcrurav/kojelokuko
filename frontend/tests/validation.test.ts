import { test } from "node:test";
import assert from "node:assert/strict";
import { validationMessage } from "../src/validation";

test("Form constraints provide Spanish guidance independent of browser language", () => {
  const message = (validity: Partial<ValidityState>, type = "text") =>
    validationMessage({
      type,
      validity,
      minLength: 6,
      min: "0",
      max: "20",
    } as HTMLInputElement);
  assert.equal(message({ valueMissing: true }), "Completa este campo.");
  assert.equal(
    message({ valueMissing: true }, "select-one"),
    "Selecciona una opción.",
  );
  assert.match(message({ typeMismatch: true }, "email"), /correo electrónico/);
  assert.equal(message({ tooShort: true }), "Escribe al menos 6 caracteres.");
  assert.equal(
    message({ rangeOverflow: true }, "number"),
    "El valor máximo es 20.",
  );
});
