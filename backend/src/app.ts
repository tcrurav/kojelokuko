import { exportCategory, importCategory } from "./category-transfer";
import express, { Request, Response, NextFunction } from "express";
import { encodeImage, readImage } from "./images";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { UniqueConstraintError } from "sequelize";
import { db, Teacher, Player, Game } from "./db";
import { AppError, requireThat } from "./domain";
import {
  requireActiveAccount,
  requireAdministrator,
  listTeachers,
  changeTeacher,
} from "./administration";
import {
  gameImage,
  createGame,
  join,
  hash,
  Identity,
  snapshot,
} from "./services";
import {
  createQuestion,
  changeQuestion,
  categorySchema,
  categoryUpdateSchema,
  categoryDeleteSchema,
  deleteCategory,
  createCategory,
  listCategories,
  updateCategory,
  selectionSchema,
  questionActivationSchema,
  getQuestion,
  listQuestions,
  questionSchema,
  questionUpdateSchema,
  questionVersionSchema,
  questionQuerySchema,
} from "./questions";
export const avatars = [
  "🤖",
  "🥷",
  "🚀",
  "🦖",
  "👽",
  "🐙",
  "🐱",
  "💻",
  "🧙",
  "🧪",
  "🛡️",
  "👻",
] as const;
const secret = () => {
  const value = process.env.JWT_SECRET;
  requireThat(
    value && value.length >= 32,
    "JWT_SECRET must contain at least 32 characters",
    500,
  );
  return value;
};
export async function authenticate(
  token: string,
  kind: string,
): Promise<Identity> {
  if (kind === "player") {
    const p = await Player.findOne({
      where: { sessionTokenHash: hash(token) },
    });
    requireThat(p, "unauthorized", 401);
    return { kind: "player", id: p.id };
  }
  try {
    const payload = jwt.verify(token, secret(), { algorithms: ["HS256"] });
    requireThat(
      typeof payload !== "string" &&
        payload.kind === "teacher" &&
        typeof payload.sub === "string",
      "unauthorized",
      401,
    );
    const account = requireActiveAccount(
      await Teacher.findByPk(Number(payload.sub)),
    );
    requireThat(
      (payload.sessionVersion ?? 0) === account.sessionVersion,
      "unauthorized",
      401,
    );
    return { kind: "teacher", id: Number(payload.sub) };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError("unauthorized", 401);
  }
}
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
const wrap =
  (fn: (req: Request, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => {
    void fn(req, res).catch(next);
  };
const credentials = z.object({
  email: z
    .string()
    .email()
    .max(120)
    .transform((s) => s.toLowerCase()),
  password: z
    .string()
    .min(10)
    .max(72)
    .refine((s) => Buffer.byteLength(s) <= 72),
});
export const app = express();
app.set("trust proxy", process.env.NODE_ENV === "production" ? 1 : false);
app.use(helmet());
function teacherBody(limit: string) {
  const parse = express.json({ limit });
  return (req: Request, res: Response, next: NextFunction) => {
    teacherOnly(req)
      .then((who) => {
        res.locals.teacherId = who.id;
        parse(req, res, next);
      })
      .catch(next);
  };
}
const questionBody = teacherBody("7mb");
app.post(
  "/api/categories/import",
  teacherBody("33mb"),
  wrap(async (req, res) => {
    res.status(201).json(await importCategory(res.locals.teacherId, req.body));
  }),
);
app.post("/api/questions", questionBody);
app.put("/api/questions/:id", questionBody);
app.use(express.json({ limit: "16kb" }));
app.get(
  "/api/health",
  wrap(async (_req, res) => {
    try {
      await db.authenticate();
      res.json({ status: "ok", database: "ok" });
    } catch {
      res.status(503).json({ status: "error", database: "unavailable" });
    }
  }),
);
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 40 }));
app.post(
  "/api/auth/register",
  wrap(async (req, res) => {
    const data = credentials
      .extend({ name: z.string().trim().min(1).max(60) })
      .strict()
      .parse(req.body);
    const teacher = await Teacher.create({
      name: data.name,
      email: data.email,
      passwordHash: await bcrypt.hash(data.password, 12),
    });
    res.status(201).json({ name: teacher.name, pendingActivation: true });
  }),
);
app.post(
  "/api/auth/login",
  wrap(async (req, res) => {
    const data = credentials.parse(req.body);
    const teacher = await Teacher.findOne({ where: { email: data.email } });
    requireThat(
      teacher &&
        !teacher.deletedAt &&
        (await bcrypt.compare(data.password, teacher.passwordHash)),
      "invalid_credentials",
      401,
    );
    requireActiveAccount(teacher);
    res.json({
      token: jwt.sign(
        { kind: "teacher", sessionVersion: teacher.sessionVersion },
        secret(),
        {
          subject: String(teacher.id),
          expiresIn: 28800,
        },
      ),
      name: teacher.name,
      role: teacher.role,
    });
  }),
);
const identity = (req: Request) =>
  authenticate(
    (req.headers.authorization || "").replace(/^Bearer /, ""),
    String(req.headers["x-session-kind"] || "teacher"),
  );
const teacherOnly = async (req: Request) => {
  const who = await identity(req);
  requireThat(who.kind === "teacher", "forbidden", 403);
  return who;
};
const resourceId = (req: Request) =>
  z.coerce.number().int().positive().parse(req.params.id);
app.get(
  "/api/admin/teachers",
  wrap(async (req, res) => {
    const who = await teacherOnly(req);
    const query = z
      .object({
        search: z.string().trim().max(120).default(""),
        page: z.coerce.number().int().min(1).max(100000).default(1),
      })
      .parse(req.query);
    res.json(await listTeachers(who.id, query.search, query.page));
  }),
);
app.put(
  "/api/admin/teachers/:id",
  wrap(async (req, res) => {
    const who = await teacherOnly(req);
    await requireAdministrator(who.id);
    const data = z.object({ isActive: z.boolean() }).strict().parse(req.body);
    await changeTeacher(who.id, resourceId(req), data.isActive);
    res.json({ ok: true });
  }),
);
app.delete(
  "/api/admin/teachers/:id",
  wrap(async (req, res) => {
    const who = await teacherOnly(req);
    await changeTeacher(who.id, resourceId(req), null);
    res.json({ ok: true });
  }),
);
app.get(
  "/api/categories/:id/export",
  wrap(async (req, res) => {
    const who = await teacherOnly(req);
    res
      .set("Cache-Control", "private, no-store")
      .attachment("category.json")
      .json(await exportCategory(who.id, resourceId(req)));
  }),
);
app.get(
  "/api/categories",
  wrap(async (req, res) => {
    res.json(await listCategories((await teacherOnly(req)).id));
  }),
);
app.post(
  "/api/categories",
  wrap(async (req, res) => {
    const who = await teacherOnly(req);
    res
      .status(201)
      .json(await createCategory(who.id, categorySchema.parse(req.body)));
  }),
);
app.delete(
  "/api/categories/:id",
  wrap(async (req, res) => {
    const who = await teacherOnly(req);
    res.json(
      await deleteCategory(
        who.id,
        resourceId(req),
        categoryDeleteSchema.parse(req.body),
      ),
    );
  }),
);
app.put(
  "/api/categories/:id",
  wrap(async (req, res) => {
    const who = await teacherOnly(req);
    res.json(
      await updateCategory(
        who.id,
        resourceId(req),
        categoryUpdateSchema.parse(req.body),
      ),
    );
  }),
);
app.get(
  "/api/questions",
  wrap(async (req, res) => {
    const who = await teacherOnly(req);
    const query = questionQuerySchema.parse(req.query);
    res.json(await listQuestions(who.id, query));
  }),
);
app.get(
  "/api/questions/:id",
  wrap(async (req, res) => {
    const who = await teacherOnly(req);
    res.json(await getQuestion(who.id, resourceId(req)));
  }),
);
const imageId = (req: Request) =>
  z.coerce.number().int().positive().parse(req.params.imageId);
function sendImage(res: Response, content: Buffer) {
  res
    .set("Cache-Control", "private, no-store")
    .type("image/webp")
    .send(content);
}
app.get(
  "/api/questions/:id/images/:imageId",
  wrap(async (req, res) => {
    const who = await teacherOnly(req);
    const question = await getQuestion(who.id, resourceId(req));
    sendImage(res, await readImage(question.imageId, imageId(req)));
  }),
);
app.get(
  "/api/games/:id/images/:imageId",
  wrap(async (req, res) => {
    sendImage(
      res,
      await gameImage(await identity(req), resourceId(req), imageId(req)),
    );
  }),
);
async function prepareQuestion(input: z.infer<typeof questionSchema>) {
  const { image, ...fields } = input;
  return {
    ...fields,
    image: typeof image === "string" ? await encodeImage(image) : image,
  };
}
app.post(
  "/api/questions",
  wrap(async (req, res) => {
    res
      .status(201)
      .json(
        await createQuestion(
          res.locals.teacherId,
          await prepareQuestion(questionSchema.parse(req.body)),
        ),
      );
  }),
);
app.put(
  "/api/questions/:id/activation",
  wrap(async (req, res) => {
    const who = await teacherOnly(req);
    const data = questionActivationSchema.parse(req.body);
    res.json(
      await changeQuestion(who.id, resourceId(req), data.version, {
        isActive: data.isActive,
      }),
    );
  }),
);
app.put(
  "/api/questions/:id",
  wrap(async (req, res) => {
    const data = questionUpdateSchema.parse(req.body);
    res.json(
      await changeQuestion(
        res.locals.teacherId,
        resourceId(req),
        data.version,
        await prepareQuestion(data.question),
      ),
    );
  }),
);
app.delete(
  "/api/questions/:id",
  wrap(async (req, res) => {
    const who = await teacherOnly(req);
    const data = questionVersionSchema.parse(req.body);
    await changeQuestion(who.id, resourceId(req), data.version, {
      deletedAt: new Date(),
    });
    res.json({ ok: true });
  }),
);
app.get(
  "/api/auth/me",
  wrap(async (req, res) => {
    const who = await identity(req);
    requireThat(who.kind === "teacher", "forbidden", 403);
    const teacher = await Teacher.findByPk(who.id);
    res.json({
      id: teacher?.id,
      name: teacher?.name,
      email: teacher?.email,
      role: teacher?.role,
    });
  }),
);
app.get(
  "/api/games",
  wrap(async (req, res) => {
    const who = await identity(req);
    requireThat(who.kind === "teacher", "forbidden", 403);
    res.json(
      await Game.findAll({
        where: { teacherId: who.id },
        order: [["id", "DESC"]],
      }),
    );
  }),
);
app.post(
  "/api/games",
  wrap(async (req, res) => {
    const who = await identity(req);
    requireThat(who.kind === "teacher", "forbidden", 403);
    const data = z
      .object({
        categories: selectionSchema,
        questionDurationSeconds: z.number().int().min(10).max(120),
        showPartnerOption: z.boolean().default(true),
        speedBonusEnabled: z.boolean().default(true),
      })
      .strict()
      .parse(req.body);
    res
      .status(201)
      .json(
        await createGame(
          who.id,
          data.categories,
          data.questionDurationSeconds,
          data.showPartnerOption,
          data.speedBonusEnabled,
        ),
      );
  }),
);
app.use("/api/join", rateLimit({ windowMs: 60_000, limit: 100 }));
app.get(
  "/api/join/:code",
  wrap(async (req, res) => {
    const game = await Game.findOne({
      where: { code: String(req.params.code).toUpperCase() },
    });
    requireThat(game, "game_not_found", 404);
    requireThat(game.status === "LOBBY", "game_closed");
    res.json({ code: game.code });
  }),
);
app.post(
  "/api/join",
  wrap(async (req, res) => {
    const data = z
      .object({
        code: z
          .string()
          .length(6)
          .transform((s) => s.toUpperCase()),
        name: z.string().trim().min(1).max(40),
        avatar: z.enum(avatars),
      })
      .strict()
      .parse(req.body);
    res.status(201).json(await join(data.code, data.name, data.avatar));
  }),
);
app.get(
  "/api/games/:id",
  wrap(async (req, res) =>
    res.json(
      await snapshot(
        await identity(req),
        z.coerce.number().int().positive().parse(req.params.id),
      ),
    ),
  ),
);
app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const result = errorPayload(error);
  res.status(result.status).json({ error: result.error });
});
