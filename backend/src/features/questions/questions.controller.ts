import { wrap, resourceId, sendImage, imageId } from "../../shared/http";
import { teacherOnly } from "../auth/auth.middleware";
import {
  getQuestion,
  listQuestions,
  questionImage,
  prepareQuestion,
  createQuestion,
  changeQuestion,
  questionQuerySchema,
  questionSchema,
  questionActivationSchema,
  questionVersionSchema,
  questionUpdateSchema,
} from "./questions.service";

export const list = wrap(async (req, res) => {
  const who = await teacherOnly(req);
  const query = questionQuerySchema.parse(req.query);
  res.json(await listQuestions(who.id, query));
});

export const get = wrap(async (req, res) => {
  const who = await teacherOnly(req);
  res.json(await getQuestion(who.id, resourceId(req)));
});

export const image = wrap(async (req, res) => {
  const who = await teacherOnly(req);
  sendImage(res, await questionImage(who.id, resourceId(req), imageId(req)));
});

export const create = wrap(async (req, res) => {
  res
    .status(201)
    .json(
      await createQuestion(
        res.locals.teacherId,
        await prepareQuestion(questionSchema.parse(req.body)),
      ),
    );
});

export const activate = wrap(async (req, res) => {
  const who = await teacherOnly(req);
  const data = questionActivationSchema.parse(req.body);
  res.json(
    await changeQuestion(who.id, resourceId(req), data.version, {
      isActive: data.isActive,
    }),
  );
});

export const update = wrap(async (req, res) => {
  const data = questionUpdateSchema.parse(req.body);
  res.json(
    await changeQuestion(
      res.locals.teacherId,
      resourceId(req),
      data.version,
      await prepareQuestion(data.question),
    ),
  );
});

export const remove = wrap(async (req, res) => {
  const who = await teacherOnly(req);
  const data = questionVersionSchema.parse(req.body);
  await changeQuestion(who.id, resourceId(req), data.version, {
    deletedAt: new Date(),
  });
  res.json({ ok: true });
});
