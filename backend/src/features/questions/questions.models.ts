import { DataTypes as D, Model } from "sequelize";
import { id, model, integer, str } from "../../shared/model";
import { db } from "../../db";
import type { Side } from "../../domain";
import { Category, CategoryEntity } from "../categories/categories.models";
type ImageRow = { id: number; content: Buffer };
export const QuestionImage = db.define<
  Model<ImageRow, Partial<ImageRow>> & ImageRow
>(
  "QuestionImage",
  {
    id: { ...id },
    content: { type: D.BLOB("medium"), allowNull: false },
  },
  { timestamps: false, freezeTableName: true },
);
const optionalImage = { type: D.INTEGER.UNSIGNED, allowNull: true };

interface QuestionRow {
  id: number;
  imageId: number | null;
  imageAlt: string | null;
  isActive: boolean;
  deletedAt: Date | null;
  version: number;
  statement: string;
  leftOption: string;
  rightOption: string;
  correctOption: Side;
  explanation: string;
  categoryId: number;
  categoryRecord?: CategoryEntity;
}
export const Question = model<QuestionRow>("Question", {
  imageId: optionalImage,
  imageAlt: { type: D.STRING(240), allowNull: true },
  isActive: { type: D.BOOLEAN, allowNull: false, defaultValue: true },
  deletedAt: { type: D.DATE(3), allowNull: true, defaultValue: null },
  version: { type: D.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
  statement: { type: D.TEXT, allowNull: false },
  leftOption: str,
  rightOption: str,
  correctOption: { type: D.ENUM("LEFT", "RIGHT"), allowNull: false },
  explanation: { type: D.TEXT, allowNull: false },
  categoryId: integer,
});
Question.belongsTo(Category, {
  as: "categoryRecord",
  foreignKey: "categoryId",
});
export type QuestionContent = Pick<
  QuestionRow,
  "statement" | "leftOption" | "rightOption" | "correctOption" | "explanation"
> & { category: string; imageAlt?: string | null };
