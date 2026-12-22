import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QuestionOptions } from "../src/components/QuestionOptions";

test("Only visible options render as cards", () => {
  for (const [leftOption, rightOption, count] of [
    ["White answer", null, 1],
    [null, "Black answer", 1],
    ["White answer", "Black answer", 2],
    [null, null, 0],
  ] as const) {
    const html = renderToStaticMarkup(createElement(QuestionOptions, { leftOption, rightOption }));
    assert.equal((html.match(/<article/g) ?? []).length, count);
    assert.equal(html.includes("BLANCO"), leftOption !== null);
    assert.equal(html.includes("NEGRO"), rightOption !== null);
    assert.ok(!html.includes("Opción oculta"));
  }
});
