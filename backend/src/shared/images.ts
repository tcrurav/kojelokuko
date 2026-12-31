import sharp from "sharp";
import { z } from "zod";
import { AppError, requireThat } from "../domain";
import { QuestionImage } from "../features/questions/questions.models";

const maxBytes = 5 * 1024 * 1024;

export const imageInput = z
  .string()
  .max(4 * Math.ceil(maxBytes / 3) + 32)
  .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/);

export async function encodeImage(value: string) {
  const [prefix, data] = value.split(",");
  const bytes = Buffer.from(data, "base64");
  requireThat(
    bytes.length <= maxBytes && bytes.toString("base64") === data,
    "invalid_image",
  );
  const supported =
    bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")) ||
    (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) ||
    (bytes.toString("latin1", 0, 4) === "RIFF" &&
      bytes.toString("latin1", 8, 12) === "WEBP");
  requireThat(supported, "invalid_image");
  try {
    const image = sharp(bytes, {
      limitInputPixels: 25000000,
      failOn: "warning",
    });
    const meta = await image.metadata();
    if (
      prefix !== "data:image/" + meta.format + ";base64" ||
      (meta.pages ?? 1) > 1
    )
      throw new Error("Unsupported image");
    return await image
      .rotate()
      .resize({
        width: 1920,
        height: 1440,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 88 })
      .toBuffer();
  } catch {
    throw new AppError("invalid_image", 400);
  }
}

export async function readImage(id: number | null, requestedId: number) {
  requireThat(id && id === requestedId, "image_not_found", 404);
  const image = await QuestionImage.findByPk(id);
  requireThat(image, "image_not_found", 404);
  return image.content;
}
