import { z } from "zod";
import { UniqueConstraintError } from "sequelize";
import { AppError } from "../domain";

export function errorPayload(error: unknown) {
  if (error instanceof Error && "type" in error) {
    if (error.type === "entity.too.large")
      return { status: 413, error: "invalid_input" };
    if (error.type === "entity.parse.failed")
      return { status: 400, error: "invalid_input" };
  }
  if (error instanceof AppError)
    return { status: error.status, error: error.code };
  if (error instanceof z.ZodError)
    return { status: 400, error: "invalid_input" };
  if (error instanceof UniqueConstraintError)
    return { status: 409, error: "already_exists" };
  console.error(
    "request_failed",
    error instanceof Error ? error.name : "unknown",
  );
  return { status: 500, error: "internal_error" };
}
