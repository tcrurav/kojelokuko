import { wrap, resourceId, sendImage, imageId } from "../../shared/http";
import { teacherOnly, identity } from "../auth/auth.middleware";
import { z } from "zod";
import { selectionSchema } from "../categories/categories.service";
import {
  gameImage,
  listGames,
  createGame,
  lobbyCode,
  join,
  snapshot,
} from "./games.service";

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

export const image = wrap(async (req, res) => {
  sendImage(
    res,
    await gameImage(await identity(req), resourceId(req), imageId(req)),
  );
});

export const list = wrap(async (req, res) => {
  res.json(await listGames((await teacherOnly(req)).id));
});

export const create = wrap(async (req, res) => {
  const who = await teacherOnly(req);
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
});

export const lookup = wrap(async (req, res) => {
  res.json(await lobbyCode(String(req.params.code)));
});

export const joinGame = wrap(async (req, res) => {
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
});

export const get = wrap(async (req, res) => {
  res.json(await snapshot(await identity(req), resourceId(req)));
});
