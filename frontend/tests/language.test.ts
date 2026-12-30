import { test } from "node:test";
import assert from "node:assert/strict";
import { chooseLanguage, setLanguage, tr, translateMessage } from "../src/i18n";
import { messages } from "../src/api";

test("Explicit language takes priority over supported browser preferences", () => {
  assert.equal(chooseLanguage("es", ["en-US"]), "es");
  assert.equal(chooseLanguage("en", ["es-ES"]), "en");
  assert.equal(chooseLanguage(null, ["fr", "en-GB", "es"]), "en");
  assert.equal(chooseLanguage(null, ["es-MX", "en"]), "es");
  assert.equal(chooseLanguage("unknown", ["fr"]), "es");
});

test("Translate application errors without translating interpolated content", () => {
  setLanguage("en");
  try {
    for (const message of Object.values(messages))
      assert.notEqual(translateMessage(message), message);
    assert.equal(
      tr("Pregunta activa: {0}", "Nombre"),
      "Active question: Nombre",
    );
  } finally {
    setLanguage("es");
  }
});
