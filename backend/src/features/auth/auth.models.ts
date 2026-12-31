import { DataTypes as D } from "sequelize";
import { model, str } from "../../shared/model";
interface TeacherRow {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  role: "teacher" | "admin";
  isActive: boolean;
  sessionVersion: number;
  deletedAt: Date | null;
}
export const Teacher = model<TeacherRow>("Teacher", {
  name: str,
  email: { ...str, unique: true },
  passwordHash: str,
  role: {
    type: D.ENUM("teacher", "admin"),
    allowNull: false,
    defaultValue: "teacher",
  },
  isActive: { type: D.BOOLEAN, allowNull: false, defaultValue: false },
  sessionVersion: {
    type: D.INTEGER.UNSIGNED,
    allowNull: false,
    defaultValue: 0,
  },
  deletedAt: { type: D.DATE(3), allowNull: true },
});
