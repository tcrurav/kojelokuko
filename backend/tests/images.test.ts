import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { imageInput, encodeImage } from "../src/shared/images";
import { questionSchema } from "../src/features/questions/questions.service";
test("Question images are optional, removable and limited to embedded raster data", () => {
  const question = {
    statement: "Which image?",
    leftOption: "One",
    rightOption: "Two",
    correctOption: "LEFT",
    explanation: "First option",
    categoryId: 1,
  };
  assert.ok(questionSchema.safeParse(question).success);
  assert.ok(questionSchema.safeParse({ ...question, image: null }).success);
  assert.equal(
    questionSchema.safeParse({ ...question, imageId: 42 }).success,
    false,
  );
  for (const value of [
    "https://example.test/x.jpg",
    "data:image/svg+xml;base64,YQ==",
    "data:image/jpeg;base64,",
    "data:image/png;base64," + "a".repeat(7 * 1024 * 1024),
  ])
    assert.equal(imageInput.safeParse(value).success, false);
});
test("Invalid bytes and mismatched formats are rejected", async () => {
  const png = await sharp({
    create: { width: 10, height: 10, channels: 3, background: "red" },
  })
    .png()
    .toBuffer();
  for (const url of [
    "data:image/png;base64,YQ==",
    "data:image/png;base64,iVBORw0KGgo=",
    "data:image/jpeg;base64," + png.toString("base64"),
  ])
    await assert.rejects(encodeImage(url), { message: "invalid_image" });
});
test("Accepted images become bounded WebP images without EXIF", async () => {
  for (const format of ["png", "jpeg", "webp"] as const) {
    const data = await sharp({
      create: { width: 2400, height: 800, channels: 3, background: "red" },
    })
      .withMetadata()
      .toFormat(format)
      .toBuffer();
    const output = await encodeImage(
      "data:image/" + format + ";base64," + data.toString("base64"),
    );
    const meta = await sharp(output).metadata();
    assert.equal(meta.format, "webp");
    assert.equal(meta.width, 1920);
    assert.equal(meta.height, 640);
    assert.equal(meta.exif, undefined);
  }
});
