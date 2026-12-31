import { db } from "../../db";

export async function databaseAvailable() {
  try {
    await db.authenticate();
    return true;
  } catch {
    return false;
  }
}
