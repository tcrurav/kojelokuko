import { requireThat, AppError } from "../../domain";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { createHash } from "node:crypto";
import { Teacher } from "./auth.models";
import { Player } from "../games/games.models";
import { requireActiveAccount } from "../administration/administration.service";

export type Identity = { kind: "teacher" | "player"; id: number };

export const hash = (token: string) =>
  createHash("sha256").update(token).digest("hex");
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

export async function registerTeacher(data: {
  name: string;
  email: string;
  password: string;
}) {
  const teacher = await Teacher.create({
    name: data.name,
    email: data.email,
    passwordHash: await bcrypt.hash(data.password, 12),
  });
  return { name: teacher.name, pendingActivation: true };
}

export async function loginTeacher(data: { email: string; password: string }) {
  const teacher = await Teacher.findOne({ where: { email: data.email } });
  requireThat(
    teacher &&
      !teacher.deletedAt &&
      (await bcrypt.compare(data.password, teacher.passwordHash)),
    "invalid_credentials",
    401,
  );
  requireActiveAccount(teacher);
  return {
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
  };
}

export async function teacherProfile(id: number) {
  const teacher = await Teacher.findByPk(id);
  return {
    id: teacher?.id,
    name: teacher?.name,
    email: teacher?.email,
    role: teacher?.role,
  };
}
