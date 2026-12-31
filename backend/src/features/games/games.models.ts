import { DataTypes as D } from "sequelize";
import { model, integer, str } from "../../shared/model";
import type { Side, Status } from "../../domain";
import type { QuestionContent } from "../questions/questions.models";
interface GameRow {
  id: number;
  teacherId: number;
  code: string;
  status: Status;
  questionCount: number;
  questionDurationSeconds: number;
  currentQuestionIndex: number;
  questionStartedAt: Date | null;
  questionExpiresAt: Date | null;
  startedAt: Date | null;
  finishedAt: Date | null;
  rankingView: string;
  speedBonusEnabled: boolean;
  showPartnerOption: boolean;
}
export const Game = model<GameRow>("Game", {
  teacherId: integer,
  code: { ...str, unique: true },
  status: {
    type: D.ENUM(
      "LOBBY",
      "READY",
      "QUESTION_ACTIVE",
      "QUESTION_FINISHED",
      "SHOWING_RANKING",
      "FINISHED",
    ),
    defaultValue: "LOBBY",
  },
  questionCount: integer,
  questionDurationSeconds: integer,
  currentQuestionIndex: { type: D.INTEGER, defaultValue: 0 },
  questionStartedAt: { type: D.DATE(3) },
  questionExpiresAt: { type: D.DATE(3) },
  startedAt: { type: D.DATE(3) },
  finishedAt: { type: D.DATE(3) },
  rankingView: { type: D.STRING, defaultValue: "hidden" },
  speedBonusEnabled: { type: D.BOOLEAN, allowNull: false, defaultValue: true },
  showPartnerOption: { type: D.BOOLEAN, allowNull: false, defaultValue: true },
});

interface PlayerRow {
  id: number;
  gameId: number;
  name: string;
  avatar: string;
  sessionTokenHash: string;
}
export const Player = model<PlayerRow>("Player", {
  gameId: integer,
  name: str,
  avatar: str,
  sessionTokenHash: { ...str, unique: true },
});

interface TeamRow {
  id: number;
  gameId: number;
  name: string;
  leftPlayerId: number;
  rightPlayerId: number;
}
export const Team = model<TeamRow>("Team", {
  gameId: integer,
  name: str,
  leftPlayerId: integer,
  rightPlayerId: integer,
});

interface TeamMemberRow {
  id: number;
  teamId: number;
  playerId: number;
  side: Side;
}
export const TeamMember = model<TeamMemberRow>("TeamMember", {
  teamId: integer,
  playerId: { ...integer, unique: true },
  side: { type: D.ENUM("LEFT", "RIGHT"), allowNull: false },
});
const optionalImage = { type: D.INTEGER.UNSIGNED, allowNull: true };

interface GameQuestionRow {
  id: number;
  imageId: number | null;
  questionSnapshot: QuestionContent;
  gameId: number;
  questionId: number | null;
  position: number;
}
export const GameQuestion = model<GameQuestionRow>("GameQuestion", {
  imageId: optionalImage,
  questionSnapshot: { type: D.JSON, allowNull: false },
  gameId: integer,
  questionId: { type: D.INTEGER.UNSIGNED, allowNull: true },
  position: integer,
});

interface TeamAnswerRow {
  id: number;
  gameId: number;
  gameQuestionId: number;
  teamId: number;
  answeredByPlayerId: number;
  selectedOption: Side;
  isCorrect: boolean;
  responseTimeMs: number;
  scoreAwarded: number;
  answeredAt: Date;
}
export const TeamAnswer = model<TeamAnswerRow>("TeamAnswer", {
  gameId: integer,
  gameQuestionId: integer,
  teamId: integer,
  answeredByPlayerId: integer,
  selectedOption: { type: D.ENUM("LEFT", "RIGHT"), allowNull: false },
  isCorrect: { type: D.BOOLEAN, allowNull: false },
  responseTimeMs: integer,
  scoreAwarded: integer,
  answeredAt: { type: D.DATE(3), allowNull: false },
});

interface PairRequestRow {
  id: number;
  gameId: number;
  requesterPlayerId: number;
  targetPlayerId: number;
  targetRelativePosition: Side;
  requestStatus: string;
}
export const PairRequest = model<PairRequestRow>("PairRequest", {
  gameId: integer,
  requesterPlayerId: integer,
  targetPlayerId: integer,
  targetRelativePosition: { type: D.ENUM("LEFT", "RIGHT"), allowNull: false },
  requestStatus: { type: D.STRING, defaultValue: "PENDING" },
});
