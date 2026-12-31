import { DataTypes as D, Model, ModelStatic } from "sequelize";
import { db } from "../db";
type Entity<T extends object> = Model<T, Partial<T>> & T;
export const id = {
  type: D.INTEGER.UNSIGNED,
  primaryKey: true,
  autoIncrement: true,
};
export const integer = { type: D.INTEGER.UNSIGNED, allowNull: false };
export const str = { type: D.STRING(120), allowNull: false };
export function model<T extends object>(
  name: string,
  fields: { [K in keyof T as Exclude<K, "id">]: object },
): ModelStatic<Entity<T>> {
  const attributes = Object.fromEntries(
    Object.entries({ id, ...fields }).map(([key, value]) => [
      key,
      { ...value },
    ]),
  );
  return db.define(name, attributes, {
    timestamps: false,
    freezeTableName: true,
  }) as ModelStatic<Entity<T>>;
}
