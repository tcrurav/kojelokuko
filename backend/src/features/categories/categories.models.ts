import { DataTypes as D, Model } from "sequelize";
import { id, str } from "../../shared/model";
import { db } from "../../db";
interface CategoryRow {
  id: number;
  teacherId: number | null;
  name: string;
  isPublic: boolean;
}
export type CategoryEntity = Model<CategoryRow, Partial<CategoryRow>> &
  CategoryRow;
export const Category = db.define<CategoryEntity>(
  "Category",
  {
    id: { ...id },
    teacherId: { type: D.INTEGER.UNSIGNED, allowNull: true },
    name: { ...str },
    isPublic: { type: D.BOOLEAN, allowNull: false, defaultValue: false },
  },
  { timestamps: false, freezeTableName: true },
);
