import { wrap } from "../../shared/http";
import { databaseAvailable } from "./health.service";

export const check = wrap(async (_req, res) => {
  const ok = await databaseAvailable();
  res
    .status(ok ? 200 : 503)
    .json(
      ok
        ? { status: "ok", database: "ok" }
        : { status: "error", database: "unavailable" },
    );
});
